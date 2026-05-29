import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

export interface XCodeConfig {
  name: string;
  version: string;
  main: string;
  dependencies: Record<string, string>;
}

export function loadConfig(cwd: string): XCodeConfig | null {
  const configPath = resolve(cwd, 'xcode.config.json');
  if (!existsSync(configPath)) return null;
  try { return JSON.parse(readFileSync(configPath, 'utf-8')) as XCodeConfig; }
  catch { return null; }
}

export function getDefaultConfig(name: string): XCodeConfig {
  return { name, version: '0.1.0', main: 'main.xc', dependencies: {} };
}