import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { Interpreter } from '../../src/compiler/codegen/interpreter';
import { TypeChecker } from '../../src/compiler/semantic/analyzer';
import {
  ClassDeclaration, NewExpression, ThisExpression, LetStatement,
} from '../../src/compiler/parser/ast';
import { XNumber, XString, XBoolean, XNull, XInstance, XClass, ValueType } from '../../src/runtime/values';

function parse(source: string) {
  return new Parser(source).parse();
}

function run(source: string) {
  return new Interpreter(source).interpret();
}

function typeCheck(source: string) {
  const program = new Parser(source).parse();
  return new TypeChecker().check(program);
}

// ─── Parser Tests ──────────────────────────────────────────────

describe('OOP Parser', () => {
  it('should parse empty class declaration', () => {
    const prog = parse('class Person {\n}');
    const cls = prog.body[0] as ClassDeclaration;
    expect(cls.kind).toBe('ClassDeclaration');
    expect(cls.name.value).toBe('Person');
    expect(cls.properties).toHaveLength(0);
    expect(cls.methods).toHaveLength(0);
  });

  it('should parse class with properties', () => {
    const prog = parse(`class Point {
  let x: Number
  let y: Number
}`);
    const cls = prog.body[0] as ClassDeclaration;
    expect(cls.name.value).toBe('Point');
    expect(cls.properties).toHaveLength(2);
    expect(cls.properties[0].name.value).toBe('x');
    expect(cls.properties[1].name.value).toBe('y');
  });

  it('should parse class with methods', () => {
    const prog = parse(`class Calculator {
  function add(a, b) {
    return a + b
  }
}`);
    const cls = prog.body[0] as ClassDeclaration;
    expect(cls.methods).toHaveLength(1);
    expect(cls.methods[0].name.value).toBe('add');
    expect(cls.methods[0].params).toHaveLength(2);
  });

  it('should parse class with both properties and methods', () => {
    const prog = parse(`class Person {
  let name: String
  let age: Number
  function init(name: String, age: Number) {
    this.name = name
    this.age = age
  }
  function greet(): String {
    return "Hello"
  }
}`);
    const cls = prog.body[0] as ClassDeclaration;
    expect(cls.properties).toHaveLength(2);
    expect(cls.methods).toHaveLength(2);
  });

  it('should parse new expression with no args', () => {
    const prog = parse('let p = new Person()');
    const stmt = prog.body[0] as LetStatement;
    const newExpr = stmt.value as NewExpression;
    expect(newExpr.kind).toBe('NewExpression');
    expect(newExpr.className.value).toBe('Person');
    expect(newExpr.args).toHaveLength(0);
  });

  it('should parse new expression with args', () => {
    const prog = parse('let p = new Person("John", 30)');
    const stmt = prog.body[0] as LetStatement;
    const newExpr = stmt.value as NewExpression;
    expect(newExpr.args).toHaveLength(2);
  });

  it('should parse this expression', () => {
    const prog = parse('let x = this');
    const stmt = prog.body[0] as LetStatement;
    const thisExpr = stmt.value as ThisExpression;
    expect(thisExpr.kind).toBe('ThisExpression');
  });

  it('should parse this.name member access', () => {
    const prog = parse('let x = this.name');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('MemberExpression');
  });
});

// ─── Interpreter Tests ─────────────────────────────────────────

describe('OOP Interpreter', () => {
  it('should create a class (as an object)', () => {
    const result = run('class Person {\n  let name: String\n}');
    expect(result).toBeInstanceOf(XClass);
    expect((result as XClass).name).toBe('Person');
  });

  it('should instantiate a class with no constructor', () => {
    const result = run(`class Point {
  let x: Number
  let y: Number
}
let p = new Point()
p`);
    expect(result).toBeInstanceOf(XInstance);
    expect((result as XInstance).klass.name).toBe('Point');
  });

  it('should instantiate class and call init constructor', () => {
    const result = run(`class Person {
  let name: String
  let age: Number
  function init(n: String, a: Number) {
    this.name = n
    this.age = a
  }
}
let p = new Person("Alice", 25)
p.name`);
    expect((result as XString).value).toBe('Alice');
  });

  it('should access class property after init', () => {
    const result = run(`class Person {
  let name: String
  let age: Number
  function init(n: String, a: Number) {
    this.name = n
    this.age = a
  }
}
let p = new Person("Bob", 30)
p.age`);
    expect((result as XNumber).value).toBe(30);
  });

  it('should call methods on instances', () => {
    const result = run(`class Greeter {
  let greeting: String
  function init(g: String) {
    this.greeting = g
  }
  function greet(name: String): String {
    return this.greeting + ", " + name
  }
}
let g = new Greeter("Hello")
g.greet("World")`);
    expect((result as XString).value).toBe('Hello, World');
  });

  it('should support this keyword inside methods', () => {
    const result = run(`class Counter {
  let count: Number
  function init() {
    this.count = 0
  }
  function increment() {
    this.count = this.count + 1
    return this.count
  }
}
let c = new Counter()
c.increment()
c.increment()
c.increment()
c.count`);
    expect((result as XNumber).value).toBe(3);
  });

  it('should create multiple independent instances', () => {
    const result = run(`class Point {
  let x: Number
  let y: Number
  function init(x: Number, y: Number) {
    this.x = x
    this.y = y
  }
}
let p1 = new Point(1, 2)
let p2 = new Point(3, 4)
p2.y`);
    expect((result as XNumber).value).toBe(4);
  });

  it('should handle nested method calls', () => {
    const result = run(`class Calc {
  function double(x: Number): Number {
    return x * 2
  }
  function quadruple(x: Number): Number {
    return this.double(this.double(x))
  }
}
let c = new Calc()
c.quadruple(5)`);
    expect((result as XNumber).value).toBe(20);
  });

  it('should return this from methods (method chaining)', () => {
    const result = run(`class Builder {
  let value: Number
  function init() {
    this.value = 0
  }
  function add(x: Number) {
    this.value = this.value + x
    return this
  }
}
let b = new Builder()
b.add(10).add(20).value`);
    expect((result as XNumber).value).toBe(30);
  });

  it('should work without init method', () => {
    const result = run(`class Simple {
  let data: Number
  function getData(): Number {
    return this.data
  }
}
let s = new Simple()
s.data`);
    expect(result).toBeInstanceOf(XNull);
  });

  it('should support class with no properties', () => {
    const result = run(`class Util {
  function double(x: Number): Number {
    return x * 2
  }
}
let u = new Util()
u.double(21)`);
    expect((result as XNumber).value).toBe(42);
  });

  it('should detect calling new on non-class', () => {
    expect(() => run('let x = 42\nlet p = new x()')).toThrow();
  });

  it('should detect calling this outside methods', () => {
    expect(() => run('let x = this')).toThrow(/Undefined variable: 'this'/);
  });
});

// ─── Type Checker Tests ────────────────────────────────────────

describe('OOP Type Checker', () => {
  it('should accept valid class declaration', () => {
    const errors = typeCheck(`class Person {
  let name: String
  let age: Number
  function init(name: String, age: Number) {
    this.name = name
    this.age = age
  }
}`);
    expect(errors).toHaveLength(0);
  });

  it('should accept new expression type check', () => {
    const errors = typeCheck(`class Point {
  let x: Number
  let y: Number
}
let p = new Point()`);
    // No errors for valid construction
    expect(errors.filter(e => e.message.includes('类'))).toHaveLength(0);
  });

  it('should report duplicate properties in class', () => {
    const errors = typeCheck(`class Bad {
  let x: Number
  let x: String
}`);
    expect(errors.some(e => e.message.includes('重复'))).toBe(true);
  });

  it('should accept type annotation with class type', () => {
    const errors = typeCheck(`class Person {
  let name: String
}
let p: Person = new Person()`);
    expect(errors).toHaveLength(0);
  });
});