import { describe, it, expect } from 'vitest';
import { XNumber, XString, XBoolean, XNull, XList, XObject, XFunction, ValueType } from '../../src/runtime/values';
import { Environment } from '../../src/runtime/environment';

describe('Runtime Values', () => {
  it('should create basic values', () => {
    expect(new XNumber(42).value).toBe(42);
    expect(new XString('hello').value).toBe('hello');
    expect(new XBoolean(true).value).toBe(true);
  });

  it('should create XList', () => {
    const list = new XList([new XNumber(1), new XString('two')]);
    expect(list.elements).toHaveLength(2);
  });

  it('should create XObject', () => {
    const obj = new XObject(new Map([['name', new XString('John')]]));
    expect(obj.properties.get('name')).toBeInstanceOf(XString);
  });
});

describe('Environment', () => {
  it('should set and get variables', () => {
    const env = new Environment();
    env.define('x', new XNumber(42));
    expect((env.lookup('x') as XNumber).value).toBe(42);
  });

  it('should support nested scopes', () => {
    const parent = new Environment();
    parent.define('x', new XNumber(10));
    const child = new Environment(parent);
    child.define('y', new XNumber(20));
    expect((child.lookup('x') as XNumber).value).toBe(10);
    expect((child.lookup('y') as XNumber).value).toBe(20);
  });

  it('should throw on undefined variable', () => {
    expect(() => new Environment().lookup('nonexistent')).toThrow();
  });

  it('should reassign variables', () => {
    const env = new Environment();
    env.define('x', new XNumber(10));
    env.assign('x', new XNumber(20));
    expect((env.lookup('x') as XNumber).value).toBe(20);
  });
});