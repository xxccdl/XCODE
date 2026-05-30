import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { BytecodeCompiler } from '../../src/compiler/bytecode/compiler';
import { VM } from '../../src/compiler/bytecode/vm';
import { XNumber, XString, XBoolean, XNull, XList, XObject, isTruthy } from '../../src/runtime/values';

function run(source: string) {
  const program = new Parser(source).parse();
  const chunk = new BytecodeCompiler().compile(program);
  return new VM().execute(chunk);
}

function numVal(v: unknown): number {
  return (v as XNumber).value;
}

function boolVal(v: unknown): boolean {
  return (v as XBoolean).value;
}

function strVal(v: unknown): string {
  return (v as XString).value;
}

describe('VM Execution', () => {
  // ── Arithmetic ──────────────────────────────────────────
  it('should execute simple addition', () => {
    expect(numVal(run('1 + 2'))).toBe(3);
  });

  it('should execute multiplication with precedence', () => {
    expect(numVal(run('1 + 2 * 3'))).toBe(7);
  });

  it('should execute parenthesized expression', () => {
    expect(numVal(run('(1 + 2) * 3'))).toBe(9);
  });

  it('should execute subtraction', () => {
    expect(numVal(run('10 - 3'))).toBe(7);
  });

  it('should execute division', () => {
    expect(numVal(run('10 / 2'))).toBe(5);
  });

  it('should execute modulo', () => {
    expect(numVal(run('10 % 3'))).toBe(1);
  });

  it('should execute negation', () => {
    expect(numVal(run('-5'))).toBe(-5);
    expect(numVal(run('-(3 + 2)'))).toBe(-5);
  });

  // ── Comparisons & Logic ─────────────────────────────────
  it('should execute comparisons', () => {
    expect(boolVal(run('5 > 3'))).toBe(true);
    expect(boolVal(run('5 < 3'))).toBe(false);
    expect(boolVal(run('5 == 5'))).toBe(true);
    expect(boolVal(run('5 != 3'))).toBe(true);
    expect(boolVal(run('5 >= 5'))).toBe(true);
    expect(boolVal(run('5 <= 3'))).toBe(false);
  });

  it('should execute logic operators', () => {
    expect(boolVal(run('true && false'))).toBe(false);
    expect(boolVal(run('true || false'))).toBe(true);
    expect(boolVal(run('!true'))).toBe(false);
    expect(boolVal(run('!false'))).toBe(true);
  });

  // ── Strings ─────────────────────────────────────────────
  it('should execute string concatenation', () => {
    expect(strVal(run('"a" + "b"'))).toBe('ab');
  });

  it('should execute string with number concatenation', () => {
    expect(strVal(run('"x" + "y"'))).toBe('xy');
  });

  // ── Variables ───────────────────────────────────────────
  it('should define and read variables', () => {
    expect(numVal(run('let x = 42\nx'))).toBe(42);
  });

  it('should reassign variables', () => {
    expect(numVal(run('let x = 10\nx = 20\nx'))).toBe(20);
  });

  it('should chain variable definitions', () => {
    expect(numVal(run('let a = 5\nlet b = a + 3\nb'))).toBe(8);
  });

  // ── Control Flow ────────────────────────────────────────
  it('should execute if-true branch', () => {
    expect(numVal(run('let x = 0\nif 5 > 3 {\n  x = 100\n}\nx'))).toBe(100);
  });

  it('should execute if-false branch', () => {
    expect(numVal(run('let x = 0\nif 5 < 3 {\n  x = 100\n} else {\n  x = 200\n}\nx'))).toBe(200);
  });

  it('should skip when condition is false', () => {
    expect(numVal(run('let x = 0\nif false {\n  x = 100\n}\nx'))).toBe(0);
  });

  it('should execute while loop', () => {
    expect(numVal(run('let x = 0\nwhile x < 5 {\n  x = x + 1\n}\nx'))).toBe(5);
  });

  it('should execute while loop with zero iterations', () => {
    expect(numVal(run('let x = 0\nwhile x < 0 {\n  x = x + 1\n}\nx'))).toBe(0);
  });

  // ── Functions ───────────────────────────────────────────
  it('should execute function call with return', () => {
    expect(numVal(run('function add(a, b) {\n  return a + b\n}\nadd(3, 4)'))).toBe(7);
  });

  it('should execute function with no return', () => {
    const result = run('function f() { let x = 1 }\nf()');
    expect(result instanceof XNull).toBe(true);
  });

  it('should execute multiple function calls', () => {
    expect(numVal(run('function double(x) {\n  return x * 2\n}\ndouble(double(3))'))).toBe(12);
  });

  // ── Lists ───────────────────────────────────────────────
  it('should create and access list', () => {
    const list = run('[1, 2, 3]') as XList;
    expect(list.elements).toHaveLength(3);
    expect((list.elements[0] as XNumber).value).toBe(1);
    expect((list.elements[1] as XNumber).value).toBe(2);
    expect((list.elements[2] as XNumber).value).toBe(3);
  });

  it('should create empty list', () => {
    const list = run('[]') as XList;
    expect(list.elements).toHaveLength(0);
  });

  // ── Objects ─────────────────────────────────────────────
  it('should create and access object', () => {
    const obj = run('{ a: 1, b: "x" }') as XObject;
    expect(obj.properties.size).toBe(2);
    expect((obj.properties.get('a') as XNumber).value).toBe(1);
    expect((obj.properties.get('b') as XString).value).toBe('x');
  });

  it('should access object member', () => {
    expect(strVal(run('let o = { n: "J" }\no.n'))).toBe('J');
  });

  // ── For-in loops ────────────────────────────────────────
  it('should execute for-in range loop', () => {
    expect(numVal(run('let s = 0\nfor i in 1..5 {\n  s = s + i\n}\ns'))).toBe(15);
  });

  it('should execute for-in list loop', () => {
    expect(numVal(run('let s = 0\nfor i in [10, 20, 30] {\n  s = s + i\n}\ns'))).toBe(60);
  });

  // ── Builtin functions ───────────────────────────────────
  it('should execute math.abs builtin', () => {
    expect(numVal(run('math.abs(-42)'))).toBe(42);
  });

  it('should execute math.max builtin', () => {
    expect(numVal(run('math.max(3, 7)'))).toBe(7);
  });

  it('should execute math.min builtin', () => {
    expect(numVal(run('math.min(3, 7)'))).toBe(3);
  });

  // ── Prefix expressions ──────────────────────────────────
  it('should execute not on truthy', () => {
    expect(boolVal(run('!5'))).toBe(false);
  });

  it('should execute not on falsy', () => {
    expect(boolVal(run('!0'))).toBe(true);
  });

  // ── Index access ────────────────────────────────────────
  it('should execute list index access', () => {
    expect(numVal(run('[10, 20, 30][1]'))).toBe(20);
  });
});
