import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'fs';
import { resolve, join, dirname } from 'path';
import { homedir } from 'os';
import * as tar from 'tar';
import { loadConfig } from '../utils/config';
import type { XCodeConfig } from '../utils/config';
import { RegistryClient, type PackageInfo } from './registry';

export interface LockEntry {
  name: string;
  version: string;
}

export interface LockFile {
  packages: Record<string, LockEntry>;
}

export class Installer {
  private packagesDir: string;
  private cwd: string;
  private global: boolean;
  private client: RegistryClient;

  constructor(global: boolean) {
    this.global = global;
    this.cwd = process.cwd();
    this.packagesDir = global
      ? join(homedir(), '.xcode', 'packages')
      : join(process.cwd(), 'xcode_packages');
    this.client = new RegistryClient();
  }

  async install(name: string, version?: string): Promise<void> {
    // 1. Query registry for package
    const pkg = await this.client.getPackage(name, version);
    const resolvedVersion = pkg.version;

    // 2. Create packages directory
    const pkgDir = join(this.packagesDir, name);
    if (!existsSync(pkgDir)) {
      mkdirSync(pkgDir, { recursive: true });
    }

    // 3. Download and extract
    await this.client.downloadPackage(name, resolvedVersion, pkgDir);

    const tarballPath = join(pkgDir, `${name}-${resolvedVersion}.tgz`);
    const extractDir = join(pkgDir, resolvedVersion);

    if (existsSync(extractDir)) {
      rmSync(extractDir, { recursive: true, force: true });
    }
    mkdirSync(extractDir, { recursive: true });

    await tar.x({ file: tarballPath, cwd: extractDir });

    // Clean up tarball
    try {
      const { unlinkSync } = await import('fs');
      unlinkSync(tarballPath);
    } catch {
      // ignore cleanup errors
    }

    // 4. Update xcode.config.json dependencies (non-global only)
    if (!this.global) {
      this.updateConfigDeps(name, resolvedVersion);
    }

    // 5. Update lock file
    this.updateLockFile(name, resolvedVersion);

    // 6. Install dependencies recursively
    if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
      for (const [depName, depVersion] of Object.entries(pkg.dependencies)) {
        const depInstaller = new Installer(this.global);
        await depInstaller.install(depName, depVersion);
      }
    }
  }

  async uninstall(name: string): Promise<void> {
    const pkgDir = join(this.packagesDir, name);
    if (existsSync(pkgDir)) {
      rmSync(pkgDir, { recursive: true, force: true });
    }

    if (!this.global) {
      this.removeFromConfigDeps(name);
    }
    this.removeFromLockFile(name);
  }

  list(): PackageInfo[] {
    const result: PackageInfo[] = [];

    if (!existsSync(this.packagesDir)) return result;

    const entries = readdirSync(this.packagesDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;

      const pkgDir = join(this.packagesDir, entry.name);
      const versions = readdirSync(pkgDir, { withFileTypes: true })
        .filter((v) => v.isDirectory());

      for (const ver of versions) {
        result.push({
          name: entry.name,
          version: ver.name,
        });
      }
    }

    return result;
  }

  getPackagesDir(): string {
    return this.packagesDir;
  }

  private loadLockFile(): LockFile {
    const lockPath = this.global
      ? join(homedir(), '.xcode', 'xpm-lock.json')
      : join(this.cwd, 'xpm-lock.json');

    if (!existsSync(lockPath)) return { packages: {} };
    try {
      return JSON.parse(readFileSync(lockPath, 'utf-8'));
    } catch {
      return { packages: {} };
    }
  }

  private saveLockFile(lock: LockFile): void {
    const lockPath = this.global
      ? join(homedir(), '.xcode', 'xpm-lock.json')
      : join(this.cwd, 'xpm-lock.json');

    const dir = dirname(lockPath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(lockPath, JSON.stringify(lock, null, 2), 'utf-8');
  }

  private updateLockFile(name: string, version: string): void {
    const lock = this.loadLockFile();
    lock.packages[name] = { name, version };
    this.saveLockFile(lock);
  }

  private removeFromLockFile(name: string): void {
    const lock = this.loadLockFile();
    delete lock.packages[name];
    this.saveLockFile(lock);
  }

  private updateConfigDeps(name: string, version: string): void {
    const config = loadConfig(this.cwd);
    if (!config) return;

    config.dependencies = config.dependencies || {};
    config.dependencies[name] = version;

    const configPath = join(this.cwd, 'xcode.config.json');
    writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  }

  private removeFromConfigDeps(name: string): void {
    const config = loadConfig(this.cwd);
    if (!config) return;

    if (config.dependencies) {
      delete config.dependencies[name];
    }

    const configPath = join(this.cwd, 'xcode.config.json');
    writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
  }
}
