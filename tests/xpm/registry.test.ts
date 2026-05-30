import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer, type Server } from 'http';
import { AddressInfo } from 'net';
import { RegistryClient, type PackageInfo } from '../../src/xpm/registry';
import { createApp } from '../../src/xpm/server';

// Mock registry server for testing
let server: Server;
let baseUrl: string;
let client: RegistryClient;

beforeAll(async () => {
  const app = createApp();

  // Seed the registry with a test package via internal API
  // We use the publish endpoint with a minimal tarball
  server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  client = new RegistryClient(baseUrl);
});

afterAll(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

// Helper: create a minimal tarball (gzip of a simple xcode.config.json)
async function createTestTarball(config: Record<string, unknown>): Promise<Buffer> {
  const tar = await import('tar');
  const { mkdirSync, writeFileSync, readFileSync, rmSync } = await import('fs');
  const { join } = await import('path');
  const { tmpdir } = await import('os');

  const dir = join(tmpdir(), `xpm-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'xcode.config.json'), JSON.stringify(config, null, 2));
  writeFileSync(join(dir, 'main.xc'), '// test package\n');

  const tarballPath = join(tmpdir(), `test-pkg-${Date.now()}.tgz`);
  await tar.c(
    { gzip: true, file: tarballPath, cwd: dir },
    ['.'],
  );

  const tarball = readFileSync(tarballPath);

  // Cleanup
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
  try { rmSync(tarballPath, { force: true }); } catch { /* ignore */ }

  return tarball;
}

describe('RegistryClient', () => {
  it('should search and return empty when no packages match', async () => {
    const results = await client.search('nonexistent_xyz_123');
    expect(results).toEqual([]);
  });

  it('should return 404 for non-existent package', async () => {
    await expect(client.getPackage('nonexistent')).rejects.toThrow('Package not found');
  });
});

describe('RegistryClient with seeded data', () => {
  beforeAll(async () => {
    // Publish a test package
    const tarball = await createTestTarball({
      name: 'test-lib',
      version: '1.0.0',
      description: 'A test library',
      author: 'Tester',
    });

    await client.publish('test-lib', '1.0.0', tarball);
  });

  it('should find published package via getPackage', async () => {
    const pkg = await client.getPackage('test-lib');
    expect(pkg.name).toBe('test-lib');
    expect(pkg.version).toBe('1.0.0');
  });

  it('should find published package via search', async () => {
    const results = await client.search('test-lib');
    expect(results.length).toBeGreaterThanOrEqual(1);
    const found = results.find((p) => p.name === 'test-lib');
    expect(found).toBeDefined();
    expect(found!.version).toBe('1.0.0');
  });

  it('should search by description', async () => {
    const results = await client.search('test library');
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it('should download package tarball', async () => {
    const { mkdtempSync, existsSync, rmSync } = await import('fs');
    const { join } = await import('path');
    const { tmpdir } = await import('os');

    const dest = mkdtempSync(join(tmpdir(), 'xpm-test-dl-'));
    try {
      await client.downloadPackage('test-lib', '1.0.0', dest);
      const tarballPath = join(dest, 'test-lib-1.0.0.tgz');
      expect(existsSync(tarballPath)).toBe(true);
    } finally {
      try { rmSync(dest, { recursive: true, force: true }); } catch { /* ignore */ }
    }
  });

  it('should get specific version', async () => {
    const pkg = await client.getPackage('test-lib', '1.0.0');
    expect(pkg.name).toBe('test-lib');
    expect(pkg.version).toBe('1.0.0');
  });

  it('should 404 for non-existent version', async () => {
    await expect(client.getPackage('test-lib', '9.9.9')).rejects.toThrow('Package not found');
  });
});

describe('Package publish and multiple versions', () => {
  it('should publish a new package and then publish a newer version', async () => {
    const tarball1 = await createTestTarball({
      name: 'multi-ver',
      version: '0.1.0',
      description: 'First version',
    });
    await client.publish('multi-ver', '0.1.0', tarball1);

    const tarball2 = await createTestTarball({
      name: 'multi-ver',
      version: '0.2.0',
      description: 'Second version',
    });
    await client.publish('multi-ver', '0.2.0', tarball2);

    // Getting without version should return latest (0.2.0)
    const latest = await client.getPackage('multi-ver');
    expect(latest.version).toBe('0.2.0');

    // Can still get old version
    const old = await client.getPackage('multi-ver', '0.1.0');
    expect(old.version).toBe('0.1.0');
  });

  it('should list all packages via /api/packages', async () => {
    // Can verify via search that multi-ver shows up
    const results = await client.search('multi-ver');
    expect(results.some((p) => p.name === 'multi-ver' && p.version === '0.1.0')).toBe(true);
    expect(results.some((p) => p.name === 'multi-ver' && p.version === '0.2.0')).toBe(true);
  });
});

describe('HTTP endpoints', () => {
  it('GET /api/health should return ok', async () => {
    const resp = await fetch(`${baseUrl}/api/health`);
    expect(resp.ok).toBe(true);
    const body = await resp.json();
    expect(body.status).toBe('ok');
  });

  it('GET /api/packages should return array', async () => {
    const resp = await fetch(`${baseUrl}/api/packages`);
    expect(resp.ok).toBe(true);
    const body = await resp.json();
    expect(Array.isArray(body)).toBe(true);
  });

  it('GET /api/search without query should return empty', async () => {
    const resp = await fetch(`${baseUrl}/api/search`);
    expect(resp.ok).toBe(true);
    const body = await resp.json();
    expect(body).toEqual([]);
  });
});
