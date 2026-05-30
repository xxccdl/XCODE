import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { logger } from '../../utils/logger';
import { Interpreter } from '../../compiler/codegen/interpreter';
import { ModuleSystem } from '../../runtime/module';
import { Parser } from '../../compiler/parser/parser';
import { BytecodeCompiler } from '../../compiler/bytecode/compiler';
import { VM } from '../../compiler/bytecode/vm';
import { XNumber, XString, XBoolean, XNull, XList, XObject, XInstance } from '../../runtime/values';

export interface RunOptions {
  vm?: boolean;
}

export function runFile(filePath: string, cwd: string, options?: RunOptions): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');

    if (options?.vm) {
      // Use bytecode VM
      const program = new Parser(source).parse();
      const compiler = new BytecodeCompiler();
      const chunk = compiler.compile(program);
      const vm = new VM();
      vm.execute(chunk);
      logger.success('Execution completed (VM mode).');
    } else {
      // Use tree-walking interpreter
      const basePath = dirname(fullPath);
      const moduleSystem = new ModuleSystem(basePath);
      new Interpreter(source, { currentFile: fullPath, moduleSystem }).interpret();
    }
  } catch (err) {
    logger.error(`Runtime error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
