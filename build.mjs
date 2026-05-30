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

console.log('Build complete: dist/index.js');