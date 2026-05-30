import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNull, XString, ValueType } from '../values';
import { safeWrite } from '../../utils/logger';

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
    safeWrite(process.stdout, output + '\n');
    return new XNull();
  }));
}