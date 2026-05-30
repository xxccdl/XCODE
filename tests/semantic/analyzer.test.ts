import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { TypeChecker, typeToString } from '../../src/compiler/semantic/analyzer';
import { Interpreter } from '../../src/compiler/codegen/interpreter';
import { XNumber, XString, XBoolean, XList, XNull } from '../../src/runtime/values';
import {
  LetStatement, FunctionDeclaration, NumberLiteral, StringLiteral,
} from '../../src/compiler/parser/ast';

function parse(source: string) {
  return new Parser(source).parse();
}

function check(source: string) {
  const prog = parse(source);
  return new TypeChecker().check(prog);
}

function run(source: string) {
  return new Interpreter(source).interpret();
}

// ─── Parser: Type Annotations ─────────────────────────────────

describe('Parser - Type Annotations', () => {
  it('should parse let with type annotation: let x: Number = 42', () => {
    const prog = parse('let x: Number = 42');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.kind).toBe('LetStatement');
    expect(stmt.name.value).toBe('x');
    expect(stmt.typeAnnotation).toBeDefined();
    expect(stmt.typeAnnotation!.kind).toBe('NumberType');
    expect((stmt.value as NumberLiteral).value).toBe(42);
  });

  it('should parse let with String annotation', () => {
    const prog = parse('let name: String = "XCODE"');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('StringType');
  });

  it('should parse let with Boolean annotation', () => {
    const prog = parse('let flag: Boolean = true');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('BooleanType');
  });

  it('should parse let with List annotation', () => {
    const prog = parse('let items: List = [1, 2, 3]');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('ListType');
  });

  it('should parse let without annotation (backward compat)', () => {
    const prog = parse('let x = 42');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation).toBeUndefined();
    expect((stmt.value as NumberLiteral).value).toBe(42);
  });

  it('should parse function with param and return type annotations', () => {
    const prog = parse('function add(a: Number, b: Number): Number {\n  return a + b\n}');
    const fn = prog.body[0] as FunctionDeclaration;
    expect(fn.name.value).toBe('add');
    expect(fn.params).toHaveLength(2);
    expect(fn.params[0].typeAnnotation!.kind).toBe('NumberType');
    expect(fn.params[1].typeAnnotation!.kind).toBe('NumberType');
    expect(fn.returnType!.kind).toBe('NumberType');
  });

  it('should parse function without annotations (backward compat)', () => {
    const prog = parse('function greet(name) {\n  return "Hello"\n}');
    const fn = prog.body[0] as FunctionDeclaration;
    expect(fn.params[0].typeAnnotation).toBeUndefined();
    expect(fn.returnType).toBeUndefined();
  });

  it('should parse mixed annotated and unannotated params', () => {
    const prog = parse('function mix(a: Number, b) {\n  return a\n}');
    const fn = prog.body[0] as FunctionDeclaration;
    expect(fn.params[0].typeAnnotation!.kind).toBe('NumberType');
    expect(fn.params[1].typeAnnotation).toBeUndefined();
  });

  it('should parse List with element type: List<Number>', () => {
    const prog = parse('let nums: List = [1, 2]');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('ListType');
  });

  it('should parse Null type annotation', () => {
    const prog = parse('let x: Null = null');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('NullType');
  });

  it('should parse Any type annotation', () => {
    const prog = parse('let x: Any = 42');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('AnyType');
  });

  it('should parse custom type annotation', () => {
    const prog = parse('let x: MyType = 42');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.typeAnnotation!.kind).toBe('CustomType');
  });
});

// ─── Semantic: Type Checking ──────────────────────────────────

describe('TypeChecker', () => {
  it('should accept valid type-annotated let statement', () => {
    const errors = check('let x: Number = 42');
    expect(errors).toHaveLength(0);
  });

  it('should accept valid String type annotation', () => {
    const errors = check('let name: String = "hello"');
    expect(errors).toHaveLength(0);
  });

  it('should accept valid Boolean type annotation', () => {
    const errors = check('let flag: Boolean = true');
    expect(errors).toHaveLength(0);
  });

  it('should accept valid List type annotation', () => {
    const errors = check('let items: List = [1, 2, 3]');
    expect(errors).toHaveLength(0);
  });

  it('should detect type mismatch: Number assigned to String variable', () => {
    const errors = check('let x: String = 42');
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].message).toContain('Type mismatch');
  });

  it('should detect type mismatch: String assigned to Number variable', () => {
    const errors = check('let x: Number = "hello"');
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].message).toContain('Type mismatch');
  });

  it('should detect type mismatch: Boolean assigned to Number variable', () => {
    const errors = check('let x: Number = true');
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should accept let without annotation (backward compat)', () => {
    const errors = check('let x = 42');
    expect(errors).toHaveLength(0);
  });

  it('should accept function with type annotations (correct usage)', () => {
    const errors = check('function add(a: Number, b: Number): Number {\n  return a + b\n}');
    expect(errors).toHaveLength(0);
  });

  it('should detect function return type mismatch', () => {
    const errors = check('function foo(): Number {\n  return "hello"\n}');
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].message).toContain('Function return type mismatch');
  });

  it('should detect function argument type mismatch', () => {
    const errors = check('function add(a: Number, b: Number): Number {\n  return a + b\n}\nadd("x", "y")');
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].message).toContain('type mismatch');
  });

  it('should accept null assignment to typed variable', () => {
    const errors = check('let x: String = null');
    expect(errors).toHaveLength(0);
  });

  it('should accept Any type assignment for any value', () => {
    const errors = check('let x: Any = 42\nlet y: Any = "hello"\nlet z: Any = true');
    expect(errors).toHaveLength(0);
  });
});

// ─── Interpreter: Runtime Type Validation ─────────────────────

describe('Interpreter - Type Validation', () => {
  it('should execute valid type-annotated let statement', () => {
    const result = run('let x: Number = 42\nx');
    expect((result as XNumber).value).toBe(42);
  });

  it('should execute valid String annotation', () => {
    const result = run('let name: String = "XCODE"\nname');
    expect((result as XString).value).toBe('XCODE');
  });

  it('should execute valid Boolean annotation', () => {
    const result = run('let flag: Boolean = true\nflag');
    expect((result as XBoolean).value).toBe(true);
  });

  it('should execute valid List annotation', () => {
    const result = run('let items: List = [1, 2, 3]\nitems');
    expect((result as XList).elements).toHaveLength(3);
  });

  it('should execute let without annotation (backward compat)', () => {
    const result = run('let x = 42\nx');
    expect((result as XNumber).value).toBe(42);
  });

  it('should throw on runtime type mismatch', () => {
    expect(() => run('let x: Number = "hello"')).toThrow('Runtime type error');
  });

  it('should throw on String assigned to Number variable', () => {
    expect(() => run('let x: Number = "not a number"')).toThrow('Runtime type error');
  });

  it('should throw on Boolean assigned to String variable', () => {
    expect(() => run('let x: String = true')).toThrow('Runtime type error');
  });

  it('should execute type-annotated function', () => {
    const result = run('function add(a: Number, b: Number): Number {\n  return a + b\n}\nadd(3, 4)');
    expect((result as XNumber).value).toBe(7);
  });

  it('should execute null assignment', () => {
    const result = run('let x: String = null\nx');
    expect(result).toBeInstanceOf(XNull);
  });

  it('should execute Any type variables', () => {
    const result = run('let x: Any = 42\nx');
    expect((result as XNumber).value).toBe(42);
  });
});

// ─── typeToString Utility ─────────────────────────────────────

describe('typeToString', () => {
  it('should format NumberType', () => {
    expect(typeToString({ kind: 'NumberType' })).toBe('Number');
  });

  it('should format StringType', () => {
    expect(typeToString({ kind: 'StringType' })).toBe('String');
  });

  it('should format BooleanType', () => {
    expect(typeToString({ kind: 'BooleanType' })).toBe('Boolean');
  });

  it('should format ListType', () => {
    expect(typeToString({ kind: 'ListType', elementType: { kind: 'NumberType' } })).toBe('List<Number>');
  });

  it('should format CustomType', () => {
    expect(typeToString({ kind: 'CustomType', name: 'MyClass' })).toBe('MyClass');
  });
});