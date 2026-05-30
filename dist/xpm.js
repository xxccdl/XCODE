#!/usr/bin/env node

// src/xpm/index.ts
import { Command } from "commander";

// src/xpm/registry.ts
import { existsSync, mkdirSync } from "fs";
import { resolve } from "path";
import { pipeline } from "stream";
import { promisify } from "util";
import * as fs from "fs";
var pipelineAsync = promisify(pipeline);
var RegistryClient = class {
  registryUrl;
  constructor(url) {
    this.registryUrl = url || process.env.XCODE_REGISTRY || "http://localhost:3456";
  }
  async search(query) {
    const url = `${this.registryUrl}/api/search?q=${encodeURIComponent(query)}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Search failed: ${resp.statusText}`);
    return resp.json();
  }
  async getPackage(name, version) {
    const url = version ? `${this.registryUrl}/api/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}` : `${this.registryUrl}/api/packages/${encodeURIComponent(name)}`;
    const resp = await fetch(url);
    if (resp.status === 404) throw new Error(`Package not found: ${name}${version ? `@${version}` : ""}`);
    if (!resp.ok) throw new Error(`Failed to get package: ${resp.statusText}`);
    return resp.json();
  }
  async downloadPackage(name, version, dest) {
    const url = `${this.registryUrl}/api/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}/download`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Download failed: ${resp.statusText}`);
    if (!existsSync(dest)) {
      mkdirSync(dest, { recursive: true });
    }
    const arrayBuffer = await resp.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const tarballPath = resolve(dest, `${name}-${version}.tgz`);
    await fs.promises.writeFile(tarballPath, buffer);
  }
  async publish(name, version, tarball) {
    const url = `${this.registryUrl}/api/packages/publish`;
    const body = JSON.stringify({
      name,
      version,
      tarball: tarball.toString("base64")
    });
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body
    });
    if (!resp.ok) {
      const errBody = await resp.text().catch(() => "");
      throw new Error(`Publish failed: ${resp.statusText}${errBody ? " - " + errBody : ""}`);
    }
  }
};

// src/xpm/installer.ts
import { existsSync as existsSync3, mkdirSync as mkdirSync2, readFileSync as readFileSync2, writeFileSync, readdirSync, rmSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";
import * as tar from "tar";

// src/utils/config.ts
import { existsSync as existsSync2, readFileSync } from "fs";
import { resolve as resolve2 } from "path";
function loadConfig(cwd) {
  const configPath = resolve2(cwd, "xcode.config.json");
  if (!existsSync2(configPath)) return null;
  try {
    return JSON.parse(readFileSync(configPath, "utf-8"));
  } catch {
    return null;
  }
}

// src/xpm/installer.ts
var Installer = class _Installer {
  packagesDir;
  cwd;
  global;
  client;
  constructor(global) {
    this.global = global;
    this.cwd = process.cwd();
    this.packagesDir = global ? join(homedir(), ".xcode", "packages") : join(process.cwd(), "xcode_packages");
    this.client = new RegistryClient();
  }
  async install(name, version) {
    const pkg = await this.client.getPackage(name, version);
    const resolvedVersion = pkg.version;
    const pkgDir = join(this.packagesDir, name);
    if (!existsSync3(pkgDir)) {
      mkdirSync2(pkgDir, { recursive: true });
    }
    await this.client.downloadPackage(name, resolvedVersion, pkgDir);
    const tarballPath = join(pkgDir, `${name}-${resolvedVersion}.tgz`);
    const extractDir = join(pkgDir, resolvedVersion);
    if (existsSync3(extractDir)) {
      rmSync(extractDir, { recursive: true, force: true });
    }
    mkdirSync2(extractDir, { recursive: true });
    await tar.x({ file: tarballPath, cwd: extractDir });
    try {
      const { unlinkSync } = await import("fs");
      unlinkSync(tarballPath);
    } catch {
    }
    if (!this.global) {
      this.updateConfigDeps(name, resolvedVersion);
    }
    this.updateLockFile(name, resolvedVersion);
    if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
      for (const [depName, depVersion] of Object.entries(pkg.dependencies)) {
        const depInstaller = new _Installer(this.global);
        await depInstaller.install(depName, depVersion);
      }
    }
  }
  async uninstall(name) {
    const pkgDir = join(this.packagesDir, name);
    if (existsSync3(pkgDir)) {
      rmSync(pkgDir, { recursive: true, force: true });
    }
    if (!this.global) {
      this.removeFromConfigDeps(name);
    }
    this.removeFromLockFile(name);
  }
  list() {
    const result = [];
    if (!existsSync3(this.packagesDir)) return result;
    const entries = readdirSync(this.packagesDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const pkgDir = join(this.packagesDir, entry.name);
      const versions = readdirSync(pkgDir, { withFileTypes: true }).filter((v) => v.isDirectory());
      for (const ver of versions) {
        result.push({
          name: entry.name,
          version: ver.name
        });
      }
    }
    return result;
  }
  getPackagesDir() {
    return this.packagesDir;
  }
  loadLockFile() {
    const lockPath = this.global ? join(homedir(), ".xcode", "xpm-lock.json") : join(this.cwd, "xpm-lock.json");
    if (!existsSync3(lockPath)) return { packages: {} };
    try {
      return JSON.parse(readFileSync2(lockPath, "utf-8"));
    } catch {
      return { packages: {} };
    }
  }
  saveLockFile(lock) {
    const lockPath = this.global ? join(homedir(), ".xcode", "xpm-lock.json") : join(this.cwd, "xpm-lock.json");
    const dir = dirname(lockPath);
    if (!existsSync3(dir)) mkdirSync2(dir, { recursive: true });
    writeFileSync(lockPath, JSON.stringify(lock, null, 2), "utf-8");
  }
  updateLockFile(name, version) {
    const lock = this.loadLockFile();
    lock.packages[name] = { name, version };
    this.saveLockFile(lock);
  }
  removeFromLockFile(name) {
    const lock = this.loadLockFile();
    delete lock.packages[name];
    this.saveLockFile(lock);
  }
  updateConfigDeps(name, version) {
    const config = loadConfig(this.cwd);
    if (!config) return;
    config.dependencies = config.dependencies || {};
    config.dependencies[name] = version;
    const configPath = join(this.cwd, "xcode.config.json");
    writeFileSync(configPath, JSON.stringify(config, null, 2), "utf-8");
  }
  removeFromConfigDeps(name) {
    const config = loadConfig(this.cwd);
    if (!config) return;
    if (config.dependencies) {
      delete config.dependencies[name];
    }
    const configPath = join(this.cwd, "xcode.config.json");
    writeFileSync(configPath, JSON.stringify(config, null, 2), "utf-8");
  }
};

// src/xpm/publisher.ts
import { mkdirSync as mkdirSync3, readFileSync as readFileSync3, writeFileSync as writeFileSync2, readdirSync as readdirSync2 } from "fs";
import { join as join2, relative } from "path";
import { tmpdir } from "os";
import * as tar2 from "tar";
var Publisher = class {
  client;
  constructor() {
    this.client = new RegistryClient();
  }
  async publish(cwd) {
    const config = loadConfig(cwd);
    if (!config) {
      throw new Error('xcode.config.json not found. Run "xcode init <name>" first.');
    }
    if (!config.name) throw new Error('Missing "name" in xcode.config.json');
    if (!config.version) throw new Error('Missing "version" in xcode.config.json');
    if (!/^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/.test(config.version)) {
      throw new Error(`Invalid version format: "${config.version}". Use semver (e.g., 0.1.0).`);
    }
    const tmpDir = tmpdir();
    const tarballDir = join2(tmpDir, `xcode-publish-${config.name}-${Date.now()}`);
    const tarballPath = join2(tmpDir, `${config.name}-${config.version}.tgz`);
    try {
      mkdirSync3(tarballDir, { recursive: true });
      writeFileSync2(
        join2(tarballDir, "xcode.config.json"),
        JSON.stringify(config, null, 2),
        "utf-8"
      );
      this.collectXCFiles(cwd, tarballDir);
      await tar2.c(
        {
          gzip: true,
          file: tarballPath,
          cwd: tarballDir
        },
        ["."]
      );
      const tarball = readFileSync3(tarballPath);
      await this.client.publish(config.name, config.version, tarball);
      console.log(`Package ${config.name}@${config.version} published successfully.`);
    } finally {
      try {
        const { rmSync: rmSync2 } = await import("fs");
        rmSync2(tarballDir, { recursive: true, force: true });
        rmSync2(tarballPath, { force: true });
      } catch {
      }
    }
  }
  collectXCFiles(sourceDir, targetDir) {
    const entries = readdirSync2(sourceDir, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = join2(sourceDir, entry.name);
      if (entry.name === "node_modules" || entry.name === "xcode_packages" || entry.name === "dist" || entry.name === ".git" || entry.name === "xpm-lock.json" || entry.name.startsWith("xpm-lock.")) {
        continue;
      }
      const relPath = relative(sourceDir, srcPath);
      const destPath = join2(targetDir, relPath);
      if (entry.isDirectory()) {
        mkdirSync3(destPath, { recursive: true });
        this.collectXCFiles(srcPath, destPath);
      } else if (entry.isFile() && entry.name.endsWith(".xc")) {
        writeFileSync2(destPath, readFileSync3(srcPath));
      }
    }
  }
};

// src/xpm/index.ts
var program = new Command();
program.name("xpm").description("XCODE Package Manager").version("0.1.0");
program.command("install <package>").description("Install an XCODE package").option("-g, --global", "Install globally").action(async (pkg, opts) => {
  try {
    const installer = new Installer(!!opts.global);
    const [name, version] = parsePackageSpec(pkg);
    await installer.install(name, version);
    console.log(`Installed ${name}${version ? `@${version}` : ""} successfully.`);
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
});
program.command("uninstall <package>").description("Uninstall an XCODE package").option("-g, --global", "Uninstall globally").action(async (pkg, opts) => {
  try {
    const installer = new Installer(!!opts.global);
    await installer.uninstall(pkg);
    console.log(`Uninstalled ${pkg} successfully.`);
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
});
program.command("publish").description("Publish current package to registry").action(async () => {
  try {
    const publisher = new Publisher();
    await publisher.publish(process.cwd());
    console.log("Published successfully.");
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
});
program.command("search <query>").description("Search for packages").action(async (query) => {
  try {
    const client = new RegistryClient();
    const results = await client.search(query);
    if (results.length === 0) {
      console.log(`No packages found matching "${query}".`);
      return;
    }
    console.log(`Found ${results.length} package(s):`);
    for (const pkg of results) {
      console.log(`  ${pkg.name}@${pkg.version} - ${pkg.description || "(no description)"}`);
      if (pkg.author) console.log(`    Author: ${pkg.author}`);
    }
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
});
program.command("list").description("List installed packages").option("-g, --global", "List global packages").action((opts) => {
  try {
    const installer = new Installer(!!opts.global);
    const packages = installer.list();
    if (packages.length === 0) {
      console.log("No packages installed.");
      return;
    }
    console.log(`Installed packages (${packages.length}):`);
    for (const pkg of packages) {
      console.log(`  ${pkg.name}@${pkg.version} - ${pkg.description || "(no description)"}`);
    }
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
});
program.parse();
function parsePackageSpec(spec) {
  const atIndex = spec.lastIndexOf("@");
  if (atIndex > 0) {
    return [spec.substring(0, atIndex), spec.substring(atIndex + 1)];
  }
  return [spec, void 0];
}
//# sourceMappingURL=xpm.js.map
