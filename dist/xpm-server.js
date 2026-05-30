// src/xpm/server.ts
import express from "express";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import * as crypto from "crypto";
var __filename = fileURLToPath(import.meta.url);
var __dirname = dirname(__filename);
function loadRegistry() {
  const dataDir = resolveDataDir();
  const dataPath = join(dataDir, "packages.json");
  if (!existsSync(dataPath)) {
    return { packages: {} };
  }
  try {
    return JSON.parse(readFileSync(dataPath, "utf-8"));
  } catch {
    return { packages: {} };
  }
}
function saveRegistry(data) {
  const dataDir = resolveDataDir();
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
  const dataPath = join(dataDir, "packages.json");
  writeFileSync(dataPath, JSON.stringify(data, null, 2), "utf-8");
}
function resolveDataDir() {
  const customDir = process.env.XCODE_REGISTRY_DATA_DIR;
  if (customDir) return customDir;
  const projectRoot = join(__dirname, "..", "..");
  return join(projectRoot, "registry-data");
}
function createApp() {
  const app2 = express();
  app2.use(express.json({ limit: "50mb" }));
  const registry = loadRegistry();
  app2.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app2.get("/api/packages", (_req, res) => {
    const result = [];
    for (const [name, versions] of Object.entries(registry.packages)) {
      for (const [version, entry] of Object.entries(versions)) {
        result.push(entry);
      }
    }
    res.json(result);
  });
  app2.get("/api/search", (req, res) => {
    const query = (req.query.q || "").toLowerCase();
    if (!query) {
      res.json([]);
      return;
    }
    const results = [];
    for (const [name, versions] of Object.entries(registry.packages)) {
      if (name.toLowerCase().includes(query)) {
        for (const [version, entry] of Object.entries(versions)) {
          results.push(entry);
        }
      } else {
        for (const [version, entry] of Object.entries(versions)) {
          const desc = (entry.description || "").toLowerCase();
          if (desc.includes(query)) {
            results.push(entry);
          }
        }
      }
    }
    res.json(results);
  });
  app2.get("/api/packages/:name", (req, res) => {
    const name = req.params.name;
    const versions = registry.packages[name];
    if (!versions || Object.keys(versions).length === 0) {
      res.status(404).json({ error: "Package not found" });
      return;
    }
    const versionKeys = Object.keys(versions).sort();
    const latest = versions[versionKeys[versionKeys.length - 1]];
    res.json(latest);
  });
  app2.get("/api/packages/:name/:version", (req, res) => {
    const { name, version } = req.params;
    const versions = registry.packages[name];
    if (!versions || !versions[version]) {
      res.status(404).json({ error: "Package version not found" });
      return;
    }
    res.json(versions[version]);
  });
  app2.get("/api/packages/:name/:version/download", (req, res) => {
    const { name, version } = req.params;
    const versions = registry.packages[name];
    if (!versions || !versions[version]) {
      res.status(404).json({ error: "Package version not found" });
      return;
    }
    const entry = versions[version];
    if (!entry.tarball) {
      res.status(404).json({ error: "No tarball available" });
      return;
    }
    const buffer = Buffer.from(entry.tarball, "base64");
    res.setHeader("Content-Type", "application/gzip");
    res.setHeader("Content-Disposition", `attachment; filename="${name}-${version}.tgz"`);
    res.send(buffer);
  });
  app2.post("/api/packages/publish", async (req, res) => {
    const { name, version, tarball: tarballB64 } = req.body;
    if (!name || !version || typeof name !== "string" || typeof version !== "string") {
      res.status(400).json({ error: "Missing name or version" });
      return;
    }
    const pkgName = name;
    const pkgVersion = version;
    if (!tarballB64 || typeof tarballB64 !== "string") {
      res.status(400).json({ error: "Missing package tarball" });
      return;
    }
    const tarball = Buffer.from(tarballB64, "base64");
    let description;
    let author;
    let dependencies;
    try {
      const tar = await import("tar");
      const tmpDir = join(resolveDataDir(), "tmp", crypto.randomUUID());
      mkdirSync(tmpDir, { recursive: true });
      const tmpFile = join(tmpDir, "upload.tgz");
      writeFileSync(tmpFile, tarball);
      tar.x({ file: tmpFile, cwd: tmpDir, sync: true });
      const configPath = join(tmpDir, "xcode.config.json");
      if (existsSync(configPath)) {
        const config = JSON.parse(readFileSync(configPath, "utf-8"));
        description = config.description;
        author = config.author;
        dependencies = config.dependencies;
      }
      const { rmSync } = await import("fs");
      try {
        rmSync(tmpDir, { recursive: true, force: true });
      } catch {
      }
    } catch {
    }
    if (!registry.packages[pkgName]) {
      registry.packages[pkgName] = {};
    }
    registry.packages[pkgName][pkgVersion] = {
      name: pkgName,
      version: pkgVersion,
      description,
      author,
      dependencies,
      tarball: tarball.toString("base64"),
      publishedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    saveRegistry(registry);
    res.status(201).json({ message: "Package published", name: pkgName, version: pkgVersion });
  });
  return app2;
}

// src/xpm/server-entry.ts
var PORT = parseInt(process.env.XCODE_REGISTRY_PORT || "3456", 10);
var app = createApp();
app.listen(PORT, () => {
  console.log(`XCODE Registry Server running on http://localhost:${PORT}`);
  console.log(`Data directory: ${resolveDataDir()}`);
});
//# sourceMappingURL=xpm-server.js.map
