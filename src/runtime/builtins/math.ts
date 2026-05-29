import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XObject } from '../values';

export function registerMath(env: Environment): void {
  const mathObj = new XObject(new Map());
  mathObj.properties.set('abs', new XBuiltinFunction('abs', (args) => new XNumber(Math.abs((args[0] as XNumber).value))));
  mathObj.properties.set('round', new XBuiltinFunction('round', (args) => new XNumber(Math.round((args[0] as XNumber).value))));
  mathObj.properties.set('ceil', new XBuiltinFunction('ceil', (args) => new XNumber(Math.ceil((args[0] as XNumber).value))));
  mathObj.properties.set('floor', new XBuiltinFunction('floor', (args) => new XNumber(Math.floor((args[0] as XNumber).value))));
  mathObj.properties.set('random', new XBuiltinFunction('random', () => new XNumber(Math.random())));
  mathObj.properties.set('sqrt', new XBuiltinFunction('sqrt', (args) => new XNumber(Math.sqrt((args[0] as XNumber).value))));
  mathObj.properties.set('sin', new XBuiltinFunction('sin', (args) => new XNumber(Math.sin((args[0] as XNumber).value))));
  mathObj.properties.set('cos', new XBuiltinFunction('cos', (args) => new XNumber(Math.cos((args[0] as XNumber).value))));
  mathObj.properties.set('max', new XBuiltinFunction('max', (args) => new XNumber(Math.max((args[0] as XNumber).value, (args[1] as XNumber).value))));
  mathObj.properties.set('min', new XBuiltinFunction('min', (args) => new XNumber(Math.min((args[0] as XNumber).value, (args[1] as XNumber).value))));
  mathObj.properties.set('pow', new XBuiltinFunction('pow', (args) => new XNumber(Math.pow((args[0] as XNumber).value, (args[1] as XNumber).value))));
  env.define('math', mathObj);
}