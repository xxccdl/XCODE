import { createReadStream, createWriteStream, existsSync, mkdirSync } from 'fs';
import { resolve, basename } from 'path';
import { pipeline } from 'stream';
import { promisify } from 'util';
import * as fs from 'fs';

const pipelineAsync = promisify(pipeline);

export interface PackageInfo {
  name: string;
  version: string;
  description?: string;
  author?: string;
  dependencies?: Record<string, string>;
}

export class RegistryClient {
  private registryUrl: string;

  constructor(url?: string) {
    this.registryUrl = url || process.env.XCODE_REGISTRY || 'http://localhost:3456';
  }

  async search(query: string): Promise<PackageInfo[]> {
    const url = `${this.registryUrl}/api/search?q=${encodeURIComponent(query)}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Search failed: ${resp.statusText}`);
    return resp.json() as Promise<PackageInfo[]>;
  }

  async getPackage(name: string, version?: string): Promise<PackageInfo> {
    const url = version
      ? `${this.registryUrl}/api/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}`
      : `${this.registryUrl}/api/packages/${encodeURIComponent(name)}`;
    const resp = await fetch(url);
    if (resp.status === 404) throw new Error(`Package not found: ${name}${version ? `@${version}` : ''}`);
    if (!resp.ok) throw new Error(`Failed to get package: ${resp.statusText}`);
    return resp.json() as Promise<PackageInfo>;
  }

  async downloadPackage(name: string, version: string, dest: string): Promise<void> {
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

  async publish(name: string, version: string, tarball: Buffer): Promise<void> {
    const url = `${this.registryUrl}/api/packages/publish`;
    const body = JSON.stringify({
      name,
      version,
      tarball: tarball.toString('base64'),
    });

    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body,
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '');
      throw new Error(`Publish failed: ${resp.statusText}${errBody ? ' - ' + errBody : ''}`);
    }
  }
}
