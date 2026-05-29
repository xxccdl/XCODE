import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XString, XList, XBoolean, XObject } from '../values';

export function registerString(env: Environment): void {
  const strObj = new XObject(new Map());
  strObj.properties.set('length', new XBuiltinFunction('length', (args) => new XNumber((args[0] as XString).value.length)));
  strObj.properties.set('upper', new XBuiltinFunction('upper', (args) => new XString((args[0] as XString).value.toUpperCase())));
  strObj.properties.set('lower', new XBuiltinFunction('lower', (args) => new XString((args[0] as XString).value.toLowerCase())));
  strObj.properties.set('trim', new XBuiltinFunction('trim', (args) => new XString((args[0] as XString).value.trim())));
  strObj.properties.set('split', new XBuiltinFunction('split', (args) => {
    const parts = (args[0] as XString).value.split((args[1] as XString).value);
    return new XList(parts.map((p: string) => new XString(p)));
  }));
  strObj.properties.set('join', new XBuiltinFunction('join', (args) => {
    const joined = (args[0] as XList).elements.map((e) => (e as XString).value).join((args[1] as XString).value);
    return new XString(joined);
  }));
  strObj.properties.set('replace', new XBuiltinFunction('replace', (args) =>
    new XString((args[0] as XString).value.split((args[1] as XString).value).join((args[2] as XString).value))
  ));
  strObj.properties.set('contains', new XBuiltinFunction('contains', (args) =>
    new XBoolean((args[0] as XString).value.includes((args[1] as XString).value))
  ));
  env.define('string', strObj);
}