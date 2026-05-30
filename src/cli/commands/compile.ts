import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { logger } from '../../utils/logger';
import { Parser } from '../../compiler/parser/parser';
import { BytecodeCompiler } from '../../compiler/bytecode/compiler';
import { opcodeName } from '../../compiler/bytecode/opcodes';

export interface CompileOptions {
  bytecode?: boolean;
}

export function compileFile(filePath: string, cwd: string, options?: CompileOptions): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');
    const program = new Parser(source).parse();

    if (options?.bytecode) {
      const compiler = new BytecodeCompiler();
      const chunk = compiler.compile(program);

      // Output bytecode as formatted JSON
      const output = {
        instructions: chunk.instructions.map((inst, i) => ({
          offset: i,
          opcode: opcodeName(inst.opcode),
          opcodeValue: inst.opcode,
          operand: inst.operand,
          line: inst.line,
        })),
        constants: chunk.constants.map((c) => {
          if (typeof c === 'object' && c !== null && 'kind' in c) {
            return { kind: (c as any).kind, summary: JSON.stringify(c).slice(0, 80) };
          }
          return c;
        }),
        names: chunk.names,
        instructionCount: chunk.instructions.length,
        constantCount: chunk.constants.length,
      };

      logger.info(`Compiling to bytecode: ${filePath}`);
      // eslint-disable-next-line no-console
      console.log(JSON.stringify(output, null, 2));
      logger.success(`Bytecode compilation successful (${chunk.instructions.length} instructions)`);
    } else {
      new Parser(source).parse();
      logger.info(`Compiling: ${filePath}`);
      logger.success('Compilation successful!');
    }
  } catch (err) {
    logger.error(`Compilation failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
