import { Environment } from '../environment';
import { registerIO } from './io';
import { registerMath } from './math';
import { registerString } from './string';
import { registerList } from './list';
import { registerTime } from './time';
import { registerJSON } from './json';
import { registerSystem } from './system';

export function registerBuiltins(env: Environment): void {
  registerIO(env);
  registerMath(env);
  registerString(env);
  registerList(env);
  registerTime(env);
  registerJSON(env);
  registerSystem(env);
}