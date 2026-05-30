import { existsSync, mkdirSync, readFileSync, writeFileSync, createWriteStream, readdirSync, statSync } from 'fs';
import { resolve, join, dirname, basename, relative } from 'path';
import { tmpdir } from 'os';
import * as tar from 'tar';
import { loadConfig } from '../utils/config';
import { RegistryClient } from './registry';

export class Publisher {
  private client: RegistryClient;

  constructor() {
    this.client = new RegistryClient();
  }

  async publish(cwd: string): Promise<void> {
    // 1. Read xcode.config.json
    const config = loadConfig(cwd);
    if (!config) {
      throw new Error('xcode.config.json not found. Run "xcode init <name>" first.');
    }

    // 2. Validate required fields
    if (!config.name) throw new Error('Missing "name" in xcode.config.json');
    if (!config.version) throw new Error('Missing "version" in xcode.config.json');

    // 3. Validate version format (semver-like)
    if (!/^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/.test(config.version)) {
      throw new Error(`Invalid version format: "${config.version}". Use semver (e.g., 0.1.0).`);
    }

    // 4. Create tarball of .xc files
    const tmpDir = tmpdir();
    const tarballDir = join(tmpDir, `xcode-publish-${config.name}-${Date.now()}`);
    const tarballPath = join(tmpDir, `${config.name}-${config.version}.tgz`);

    try {
      mkdirSync(tarballDir, { recursive: true });

      // Copy xcode.config.json to tarball
      writeFileSync(
        join(tarballDir, 'xcode.config.json'),
        JSON.stringify(config, null, 2),
        'utf-8',
      );

      // Collect .xc files from the project directory
      this.collectXCFiles(cwd, tarballDir);

      // Create the tarball
      await tar.c(
        {
          gzip: true,
          file: tarballPath,
          cwd: tarballDir,
        },
        ['.'],
      );

      // 5. Upload to registry
      const tarball = readFileSync(tarballPath);
      await this.client.publish(config.name, config.version, tarball);

      console.log(`Package ${config.name}@${config.version} published successfully.`);
    } finally {
      // Cleanup temporary files
      try {
        const { rmSync } = await import('fs');
        rmSync(tarballDir, { recursive: true, force: true });
        rmSync(tarballPath, { force: true });
      } catch {
        // ignore cleanup errors
      }
    }
  }

  private collectXCFiles(sourceDir: string, targetDir: string): void {
    const entries = readdirSync(sourceDir, { withFileTypes: true });

    for (const entry of entries) {
      const srcPath = join(sourceDir, entry.name);

      // Skip common non-project directories/files
      if (
        entry.name === 'node_modules' ||
        entry.name === 'xcode_packages' ||
        entry.name === 'dist' ||
        entry.name === '.git' ||
        entry.name === 'xpm-lock.json' ||
        entry.name.startsWith('xpm-lock.')
      ) {
        continue;
      }

      const relPath = relative(sourceDir, srcPath);
      const destPath = join(targetDir, relPath);

      if (entry.isDirectory()) {
        mkdirSync(destPath, { recursive: true });
        this.collectXCFiles(srcPath, destPath);
      } else if (entry.isFile() && entry.name.endsWith('.xc')) {
        writeFileSync(destPath, readFileSync(srcPath));
      }
    }
  }
}
