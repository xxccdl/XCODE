import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XString, XObject } from '../values';

export function registerTime(env: Environment): void {
  const timeObj = new XObject(new Map());
  timeObj.properties.set('now', new XBuiltinFunction('now', () => new XNumber(Date.now())));
  timeObj.properties.set('formatDate', new XBuiltinFunction('formatDate', (args) => {
    const date = new Date((args[0] as XNumber).value);
    const pad = (n: number) => String(n).padStart(2, '0');
    let fmt = (args[1] as XString).value || 'YYYY-MM-DD HH:mm:ss';
    fmt = fmt.replace('YYYY', String(date.getFullYear()))
      .replace('MM', pad(date.getMonth() + 1))
      .replace('DD', pad(date.getDate()))
      .replace('HH', pad(date.getHours()))
      .replace('mm', pad(date.getMinutes()))
      .replace('ss', pad(date.getSeconds()));
    return new XString(fmt);
  }));
  env.define('time', timeObj);
}