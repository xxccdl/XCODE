import { describe, it, expect } from 'vitest';
import { Interpreter } from '../../src/compiler/codegen/interpreter';
import { XNumber, XString, XBoolean, XList, XObject, ValueType } from '../../src/runtime/values';

function run(source: string) { return new Interpreter(source).interpret(); }

describe('Interpreter', () => {
  it('should evaluate arithmetic', () => {
    expect((run('1 + 2 * 3') as XNumber).value).toBe(7);
    expect((run('(1 + 2) * 3') as XNumber).value).toBe(9);
  });

  it('should evaluate comparisons and logic', () => {
    expect((run('5 > 3') as XBoolean).value).toBe(true);
    expect((run('5 == 5') as XBoolean).value).toBe(true);
    expect((run('true && false') as XBoolean).value).toBe(false);
    expect((run('!true') as XBoolean).value).toBe(false);
  });

  it('should evaluate string concat', () => {
    expect((run('"a" + "b"') as XString).value).toBe('ab');
  });

  it('should work with variables', () => {
    expect((run('let x = 42\nx') as XNumber).value).toBe(42);
  });

  it('should evaluate if-else', () => {
    expect((run('let x = 0\nif 5 > 3 {\n  x = 100\n}\nx') as XNumber).value).toBe(100);
  });

  it('should evaluate while loop', () => {
    expect((run('let x = 0\nwhile x < 5 {\n  x = x + 1\n}\nx') as XNumber).value).toBe(5);
  });

  it('should evaluate for-in with range', () => {
    expect((run('let s = 0\nfor i in 1..5 {\n  s = s + i\n}\ns') as XNumber).value).toBe(15);
  });

  it('should evaluate function call', () => {
    expect((run('function add(a, b) {\n  return a + b\n}\nadd(3, 4)') as XNumber).value).toBe(7);
  });

  it('should evaluate list and object', () => {
    const list = run('[1, 2, 3]') as XList;
    expect(list.elements).toHaveLength(3);
    const obj = run('{ a: 1, b: "x" }') as XObject;
    expect(obj.properties.size).toBe(2);
  });

  it('should evaluate member access', () => {
    expect((run('let o = { n: "J" }\no.n') as XString).value).toBe('J');
  });

  it('should evaluate math builtins', () => {
    expect((run('math.abs(-42)') as XNumber).value).toBe(42);
  });
});