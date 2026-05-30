import express from 'express';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import * as crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface PackageEntry {
  name: string;
  version: string;
  description?: string;
  author?: string;
  dependencies?: Record<string, string>;
  tarball?: string; // base64 encoded tarball
  publishedAt: string;
}

interface RegistryData {
  packages: Record<string, Record<string, PackageEntry>>;
}

function loadRegistry(): RegistryData {
  const dataDir = resolveDataDir();
  const dataPath = join(dataDir, 'packages.json');

  if (!existsSync(dataPath)) {
    return { packages: {} };
  }

  try {
    return JSON.parse(readFileSync(dataPath, 'utf-8'));
  } catch {
    return { packages: {} };
  }
}

function saveRegistry(data: RegistryData): void {
  const dataDir = resolveDataDir();
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
  const dataPath = join(dataDir, 'packages.json');
  writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
}

export function resolveDataDir(): string {
  const customDir = process.env.XCODE_REGISTRY_DATA_DIR;
  if (customDir) return customDir;

  // Default to project root: registry-data/
  // Go up from src/xpm/server.ts -> project root
  const projectRoot = join(__dirname, '..', '..');
  return join(projectRoot, 'registry-data');
}

export function createApp() {
  const app = express();

  // Parse JSON bodies (up to 50mb)
  app.use(express.json({ limit: '50mb' }));

  const registry = loadRegistry();

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // GET /api/packages - List all packages
  app.get('/api/packages', (_req, res) => {
    const result: PackageEntry[] = [];
    for (const [name, versions] of Object.entries(registry.packages)) {
      for (const [version, entry] of Object.entries(versions)) {
        result.push(entry);
      }
    }
    res.json(result);
  });

  // GET /api/search?q=query - Search packages
  app.get('/api/search', (req, res) => {
    const query = (req.query.q as string || '').toLowerCase();
    if (!query) {
      res.json([]);
      return;
    }

    const results: PackageEntry[] = [];
    for (const [name, versions] of Object.entries(registry.packages)) {
      if (name.toLowerCase().includes(query)) {
        for (const [version, entry] of Object.entries(versions)) {
          results.push(entry);
        }
      } else {
        for (const [version, entry] of Object.entries(versions)) {
          const desc = (entry.description || '').toLowerCase();
          if (desc.includes(query)) {
            results.push(entry);
          }
        }
      }
    }
    res.json(results);
  });

  // GET /api/packages/:name - Get package info (latest version)
  app.get('/api/packages/:name', (req, res) => {
    const name = req.params.name;
    const versions = registry.packages[name];

    if (!versions || Object.keys(versions).length === 0) {
      res.status(404).json({ error: 'Package not found' });
      return;
    }

    // Return latest version (last in object order, but we sort)
    const versionKeys = Object.keys(versions).sort();
    const latest = versions[versionKeys[versionKeys.length - 1]];
    res.json(latest);
  });

  // GET /api/packages/:name/:version - Get specific version
  app.get('/api/packages/:name/:version', (req, res) => {
    const { name, version } = req.params;
    const versions = registry.packages[name];

    if (!versions || !versions[version]) {
      res.status(404).json({ error: 'Package version not found' });
      return;
    }

    res.json(versions[version]);
  });

  // GET /api/packages/:name/:version/download - Download tarball
  app.get('/api/packages/:name/:version/download', (req, res) => {
    const { name, version } = req.params;
    const versions = registry.packages[name];

    if (!versions || !versions[version]) {
      res.status(404).json({ error: 'Package version not found' });
      return;
    }

    const entry = versions[version];
    if (!entry.tarball) {
      res.status(404).json({ error: 'No tarball available' });
      return;
    }

    const buffer = Buffer.from(entry.tarball, 'base64');
    res.setHeader('Content-Type', 'application/gzip');
    res.setHeader('Content-Disposition', `attachment; filename="${name}-${version}.tgz"`);
    res.send(buffer);
  });

  // POST /api/packages/publish - Publish a package
  app.post('/api/packages/publish', async (req, res) => {
    const { name, version, tarball: tarballB64 } = req.body as Record<string, unknown>;

    if (!name || !version || typeof name !== 'string' || typeof version !== 'string') {
      res.status(400).json({ error: 'Missing name or version' });
      return;
    }

    const pkgName: string = name;
    const pkgVersion: string = version;

    if (!tarballB64 || typeof tarballB64 !== 'string') {
      res.status(400).json({ error: 'Missing package tarball' });
      return;
    }

    const tarball = Buffer.from(tarballB64, 'base64');

    // Read xcode.config.json from tarball to extract metadata
    let description: string | undefined;
    let author: string | undefined;
    let dependencies: Record<string, string> | undefined;

    try {
      const tar = await import('tar');
      const tmpDir = join(resolveDataDir(), 'tmp', crypto.randomUUID());
      mkdirSync(tmpDir, { recursive: true });
      const tmpFile = join(tmpDir, 'upload.tgz');
      writeFileSync(tmpFile, tarball);
      tar.x({ file: tmpFile, cwd: tmpDir, sync: true });

      const configPath = join(tmpDir, 'xcode.config.json');
      if (existsSync(configPath)) {
        const config = JSON.parse(readFileSync(configPath, 'utf-8'));
        description = config.description;
        author = config.author;
        dependencies = config.dependencies;
      }

      // Cleanup
      const { rmSync } = await import('fs');
      try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
    } catch {
      // If we can't extract metadata, continue without it
    }

    // Store in registry
    if (!registry.packages[pkgName]) {
      registry.packages[pkgName] = {};
    }

    registry.packages[pkgName][pkgVersion] = {
      name: pkgName,
      version: pkgVersion,
      description,
      author,
      dependencies,
      tarball: tarball.toString('base64'),
      publishedAt: new Date().toISOString(),
    };

    saveRegistry(registry);
    res.status(201).json({ message: 'Package published', name: pkgName, version: pkgVersion });
  });

  return app;
}
