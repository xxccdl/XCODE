import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { logger } from '../../utils/logger';
import { Interpreter } from '../../compiler/codegen/interpreter';
import { ModuleSystem } from '../../runtime/module';

export function runFile(filePath: string, cwd: string): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');
    const basePath = dirname(fullPath);
    const moduleSystem = new ModuleSystem(basePath);
    new Interpreter(source, { currentFile: fullPath, moduleSystem }).interpret();
  } catch (err) {
    logger.error(`Runtime error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}