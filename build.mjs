import * as esbuild from 'esbuild';
import { rmSync } from 'fs';

rmSync('dist', { recursive: true, force: true });

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'dist/index.js',
  format: 'esm',
  sourcemap: true,
  charset: 'utf8',
  external: ['commander', 'chalk', 'iconv-lite'],
  banner: {
    js: '#!/usr/bin/env node',
  },
});

await esbuild.build({
  entryPoints: ['src/xpm/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'dist/xpm.js',
  format: 'esm',
  sourcemap: true,
  charset: 'utf8',
  external: ['commander', 'chalk', 'express', 'tar'],
  banner: {
    js: '#!/usr/bin/env node',
  },
});

await esbuild.build({
  entryPoints: ['src/xpm/server-entry.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'dist/xpm-server.js',
  format: 'esm',
  sourcemap: true,
  charset: 'utf8',
  external: ['express', 'tar'],
});

await esbuild.build({
  entryPoints: ['src/xcode-lsp/cli.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'dist/xcode-lsp.js',
  format: 'esm',
  sourcemap: true,
  charset: 'utf8',
  external: [],
  banner: {
    js: '#!/usr/bin/env node',
  },
});

console.log('Build complete: dist/index.js, dist/xpm.js, dist/xpm-server.js, dist/xcode-lsp.js');