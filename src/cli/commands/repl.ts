import * as readline from 'readline';
import { Interpreter } from '../../compiler/codegen/interpreter';
import { logger, safeWrite } from '../../utils/logger';
import { RuntimeValue, XNumber, XString, XBoolean, XNull, XList, XObject, ValueType } from '../../runtime/values';

function show(val: RuntimeValue): string {
  switch (val.type) {
    case ValueType.NUMBER: return String((val as XNumber).value);
    case ValueType.STRING: return `"${(val as XString).value}"`;
    case ValueType.BOOLEAN: return String((val as XBoolean).value);
    case ValueType.NULL: return 'null';
    case ValueType.LIST: return `[${(val as XList).elements.map(show).join(', ')}]`;
    case ValueType.OBJECT: {
      const entries: string[] = [];
      (val as XObject).properties.forEach((v, k) => entries.push(`${k}: ${show(v)}`));
      return `{ ${entries.join(', ')} }`;
    }
    default: return String(val);
  }
}

export function startRepl(): void {
  logger.success('XCODE Interactive Shell v0.1.0');
  logger.info('Type .exit to quit, .help for help\n');

  const rl = readline.createInterface({
    input: process.stdin, output: process.stdout,
    prompt: '\x1b[32m>\x1b[0m ',
  });
  rl.prompt();

  rl.on('line', (line: string) => {
    const trimmed = line.trim();
    if (trimmed === '.exit' || trimmed === '.quit') { rl.close(); return; }
    if (trimmed === '.help') {
      logger.info('.exit/.quit - Exit | .help - Help | <expr> - Evaluate');
      rl.prompt(); return;
    }
    if (trimmed === '') { rl.prompt(); return; }
    try {
      const result = new Interpreter(trimmed).interpret();
      safeWrite(process.stdout, `\x1b[35m${show(result)}\x1b[0m\n`);
    } catch (err) { logger.error(String(err)); }
    rl.prompt();
  });

  rl.on('close', () => { process.stdout.write('Goodbye!\n'); process.exit(0); });
}