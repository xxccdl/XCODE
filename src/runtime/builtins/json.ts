import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XString, XNumber, XBoolean, XNull, XList, XObject, ValueType } from '../values';

function toJS(val: RuntimeValue): unknown {
  switch (val.type) {
    case ValueType.NUMBER: return (val as XNumber).value;
    case ValueType.STRING: return (val as XString).value;
    case ValueType.BOOLEAN: return (val as XBoolean).value;
    case ValueType.NULL: return null;
    case ValueType.LIST: return (val as XList).elements.map(toJS);
    case ValueType.OBJECT: {
      const obj: Record<string, unknown> = {};
      (val as XObject).properties.forEach((v, k) => { obj[k] = toJS(v); });
      return obj;
    }
    default: return null;
  }
}

function fromJS(val: unknown): RuntimeValue {
  if (val === null || val === undefined) return new XNull();
  if (typeof val === 'number') return new XNumber(val);
  if (typeof val === 'string') return new XString(val);
  if (typeof val === 'boolean') return new XBoolean(val);
  if (Array.isArray(val)) return new XList(val.map(fromJS));
  if (typeof val === 'object') {
    const map = new Map<string, RuntimeValue>();
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      map.set(k, fromJS(v));
    }
    return new XObject(map);
  }
  return new XNull();
}

export function registerJSON(env: Environment): void {
  const jsonObj = new XObject(new Map());
  jsonObj.properties.set('stringify', new XBuiltinFunction('stringify', (args) => new XString(JSON.stringify(toJS(args[0])))));
  jsonObj.properties.set('parse', new XBuiltinFunction('parse', (args) => fromJS(JSON.parse((args[0] as XString).value))));
  env.define('json', jsonObj);
}