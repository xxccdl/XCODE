import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XList, XBoolean, XObject } from '../values';

export function registerList(env: Environment): void {
  const listObj = new XObject(new Map());
  listObj.properties.set('length', new XBuiltinFunction('length', (args) => new XNumber((args[0] as XList).elements.length)));
  listObj.properties.set('push', new XBuiltinFunction('push', (args) => new XList([...(args[0] as XList).elements, args[1]])));
  listObj.properties.set('pop', new XBuiltinFunction('pop', (args) => new XList((args[0] as XList).elements.slice(0, -1))));
  listObj.properties.set('first', new XBuiltinFunction('first', (args) => (args[0] as XList).elements[0] || new XList([])));
  listObj.properties.set('last', new XBuiltinFunction('last', (args) => {
    const elems = (args[0] as XList).elements;
    return elems[elems.length - 1] || new XList([]);
  }));
  listObj.properties.set('sort', new XBuiltinFunction('sort', (args) => {
    const sorted = [...(args[0] as XList).elements].sort((a, b) => {
      if (a instanceof XNumber && b instanceof XNumber) return a.value - b.value;
      return 0;
    });
    return new XList(sorted);
  }));
  listObj.properties.set('reverse', new XBuiltinFunction('reverse', (args) => new XList([...(args[0] as XList).elements].reverse())));
  listObj.properties.set('slice', new XBuiltinFunction('slice', (args) =>
    new XList((args[0] as XList).elements.slice((args[1] as XNumber).value, (args[2] as XNumber).value))
  ));
  env.define('list', listObj);
}