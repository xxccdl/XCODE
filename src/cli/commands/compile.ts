import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { logger } from '../../utils/logger';
import { Tokenizer } from '../../compiler/lexer/tokenizer';
import { Parser } from '../../compiler/parser/parser';

export function compileFile(filePath: string, cwd: string): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');
    const tokens = new Tokenizer(source).tokenize();
    new Parser(source).parse();
    logger.info(`Compiling: ${filePath}`);
    logger.success('Compilation successful!');
  } catch (err) {
    logger.error(`Compilation failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}