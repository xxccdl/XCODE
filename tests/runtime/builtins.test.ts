import { describe, it, expect } from 'vitest';
import { registerBuiltins } from '../../src/runtime/builtins/index';
import { Environment } from '../../src/runtime/environment';
import { XNumber, XString, XObject, XList, XBuiltinFunction, ValueType } from '../../src/runtime/values';

function createEnv() { const env = new Environment(); registerBuiltins(env); return env; }

describe('Builtins - Math', () => {
  it('math.abs works', () => {
    const env = createEnv();
    const mathMod = env.lookup('math') as XObject;
    const absFn = mathMod.properties.get('abs') as XBuiltinFunction;
    expect((absFn.fn([new XNumber(-42)], env) as XNumber).value).toBe(42);
  });

  it('math.random returns [0,1)', () => {
    const env = createEnv();
    const fn = (env.lookup('math') as XObject).properties.get('random') as XBuiltinFunction;
    const r = (fn.fn([], env) as XNumber).value;
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThan(1);
  });
});

describe('Builtins - String', () => {
  it('string.length works', () => {
    const env = createEnv();
    const fn = (env.lookup('string') as XObject).properties.get('length') as XBuiltinFunction;
    expect((fn.fn([new XString('hello')], env) as XNumber).value).toBe(5);
  });

  it('string.upper works', () => {
    const env = createEnv();
    const fn = (env.lookup('string') as XObject).properties.get('upper') as XBuiltinFunction;
    expect((fn.fn([new XString('hello')], env) as XString).value).toBe('HELLO');
  });
});

describe('Builtins - List', () => {
  it('list.length works', () => {
    const env = createEnv();
    const fn = (env.lookup('list') as XObject).properties.get('length') as XBuiltinFunction;
    expect((fn.fn([new XList([new XNumber(1), new XNumber(2)])], env) as XNumber).value).toBe(2);
  });

  it('list.sort works', () => {
    const env = createEnv();
    const fn = (env.lookup('list') as XObject).properties.get('sort') as XBuiltinFunction;
    const result = fn.fn([new XList([new XNumber(3), new XNumber(1), new XNumber(2)])], env) as XList;
    expect(result.elements.map(e => (e as XNumber).value)).toEqual([1, 2, 3]);
  });
});