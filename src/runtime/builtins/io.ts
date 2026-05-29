import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNull, XString, ValueType } from '../values';

export function registerIO(env: Environment): void {
  env.define('print', new XBuiltinFunction('print', (args: RuntimeValue[]) => {
    const output = args.map(arg => {
      switch (arg.type) {
        case ValueType.STRING: return (arg as XString).value;
        case ValueType.NUMBER: return String((arg as any).value);
        case ValueType.BOOLEAN: return String((arg as any).value);
        case ValueType.NULL: return 'null';
        default: return String((arg as any).value);
      }
    }).join(' ');
    process.stdout.write(output + '\n');
    return new XNull();
  }));
}