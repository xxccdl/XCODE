import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { LetStatement, FunctionDeclaration, IfStatement, WhileStatement, ForStatement,
  InfixExpression, CallExpression, NumberLiteral, StringLiteral, ListLiteral, ObjectLiteral } from '../../src/compiler/parser/ast';

function parse(source: string) {
  return new Parser(source).parse();
}

describe('Parser', () => {
  it('should parse let statement', () => {
    const prog = parse('let x = 42');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.kind).toBe('LetStatement');
    expect(stmt.name.value).toBe('x');
    expect((stmt.value as NumberLiteral).value).toBe(42);
  });

  it('should respect operator precedence (1+2*3)', () => {
    const prog = parse('let x = 1 + 2 * 3');
    const expr = (prog.body[0] as LetStatement).value as InfixExpression;
    expect(expr.operator).toBe('+');
    expect((expr.right as InfixExpression).operator).toBe('*');
  });

  it('should parse function declaration', () => {
    const prog = parse('function add(a, b) {\n  return a + b\n}');
    const fn = prog.body[0] as FunctionDeclaration;
    expect(fn.name.value).toBe('add');
    expect(fn.params).toHaveLength(2);
    expect(fn.body).toHaveLength(1);
  });

  it('should parse if-else', () => {
    const prog = parse('if x > 0 {\n  print("p")\n} else {\n  print("n")\n}');
    const stmt = prog.body[0] as IfStatement;
    expect(stmt.consequence).toHaveLength(1);
    expect(stmt.alternative).toHaveLength(1);
  });

  it('should parse while loop', () => {
    const prog = parse('while c > 0 {\n  c = c - 1\n}');
    expect((prog.body[0] as WhileStatement).body).toHaveLength(1);
  });

  it('should parse for-in loop', () => {
    const prog = parse('for i in 1..10 {\n  print(i)\n}');
    expect((prog.body[0] as ForStatement).variable.value).toBe('i');
  });

  it('should parse list and object literals', () => {
    const prog1 = parse('let a = [1, "two", true]');
    expect(((prog1.body[0] as LetStatement).value as ListLiteral).elements).toHaveLength(3);
    const prog2 = parse('let o = { name: "J", age: 30 }');
    expect(((prog2.body[0] as LetStatement).value as ObjectLiteral).properties.size).toBe(2);
  });

  it('should parse call and member expressions', () => {
    const prog = parse('print("hello")');
    const call = ((prog.body[0] as any).expression as CallExpression);
    expect(call.args).toHaveLength(1);
  });
});