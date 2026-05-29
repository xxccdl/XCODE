import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNull, XObject } from '../values';

export function registerSystem(env: Environment): void {
  const sysObj = new XObject(new Map());
  sysObj.properties.set('exit', new XBuiltinFunction('exit', (args) => {
    process.exit(args.length > 0 ? Number((args[0] as any).value) : 0);
    return new XNull();
  }));
  env.define('system', sysObj);
}