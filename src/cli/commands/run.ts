import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { logger } from '../../utils/logger';
import { Interpreter } from '../../compiler/codegen/interpreter';

export function runFile(filePath: string, cwd: string): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');
    new Interpreter(source).interpret();
  } catch (err) {
    logger.error(`Runtime error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}