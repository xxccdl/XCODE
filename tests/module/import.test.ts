import { describe, it, expect } from 'vitest';
import { resolve } from 'path';
import { Interpreter } from '../../src/compiler/codegen/interpreter';
import { ModuleSystem } from '../../src/runtime/module';
import { XNumber, XString, XFunction, XNull } from '../../src/runtime/values';
import { readFileSync } from 'fs';

const fixturesPath = resolve(__dirname, 'fixtures');

function createInterpreter(source: string): Interpreter {
  const moduleSystem = new ModuleSystem(fixturesPath);
  return new Interpreter(source, { currentFile: resolve(fixturesPath, 'main.xc'), moduleSystem });
}

describe('Module Import/Export System', () => {
  it('should parse import statement (wildcard)', () => {
    const source = 'import "math.xc"\nprint(add(1, 2))';
    const interp = createInterpreter(source);
    const result = interp.interpret();
    // Should not throw - imports are lazy evaluated at runtime
    expect(true).toBe(true);
  });

  it('should parse import statement (named)', () => {
    const source = 'import { add } from "math.xc"\nprint(add(1, 2))';
    const interp = createInterpreter(source);
    const result = interp.interpret();
    expect(true).toBe(true);
  });

  it('should parse export statement with function', () => {
    const exportSource = 'export function add(a, b) {\n  return a + b\n}';
    // Just verify it parses without error
    const interp = new Interpreter(exportSource, {
      moduleMode: true,
      currentFile: resolve(fixturesPath, 'test.xc'),
    });
    interp.interpret();
    const exports = interp.getExports();
    const add = exports.lookup('add') as XFunction;
    expect(add.type).toBe('FUNCTION');
    expect(add.name).toBe('add');
  });

  it('should parse export statement with let', () => {
    const exportSource = 'export let PI = 3.14159';
    const interp = new Interpreter(exportSource, {
      moduleMode: true,
      currentFile: resolve(fixturesPath, 'test.xc'),
    });
    interp.interpret();
    const exports = interp.getExports();
    const pi = exports.lookup('PI') as XNumber;
    expect(pi.type).toBe('NUMBER');
    expect(pi.value).toBeCloseTo(3.14159);
  });

  it('should not export non-exported symbols', () => {
    const source = readFileSync(resolve(fixturesPath, 'math.xc'), 'utf-8');
    const interp = new Interpreter(source, {
      moduleMode: true,
      currentFile: resolve(fixturesPath, 'math.xc'),
    });
    interp.interpret();
    const exports = interp.getExports();

    // Exported symbols should be accessible
    expect(exports.lookup('add')).toBeDefined();
    expect((exports.lookup('PI') as XNumber).value).toBeCloseTo(3.14159);

    // Private symbol should NOT be accessible
    expect(() => exports.lookup('secret')).toThrow();
  });

  it('should wildcard import all exported symbols', () => {
    const source = 'import "math.xc"\nlet result = add(2, 3)\nlet piVal = PI';
    const interp = createInterpreter(source);
    interp.interpret();

    // After interpretation, the symbols should be defined in the env
    // We can verify by evaluating expressions
    const env = (interp as any).globalEnv;
    const addFn = env.lookup('add') as XFunction;
    expect(addFn.type).toBe('FUNCTION');
    expect(addFn.name).toBe('add');

    const piVal = env.lookup('PI') as XNumber;
    expect(piVal.value).toBeCloseTo(3.14159);
  });

  it('should named import specific symbols only', () => {
    const source = 'import { add } from "math.xc"\nlet result = add(2, 3)';
    const interp = createInterpreter(source);
    interp.interpret();

    const env = (interp as any).globalEnv;
    // add should be available
    const addFn = env.lookup('add') as XFunction;
    expect(addFn.type).toBe('FUNCTION');

    // PI should NOT be available (not imported)
    expect(() => env.lookup('PI')).toThrow();
  });

  it('should handle function call on imported function', () => {
    const source = 'import "greet.xc"\nlet message = greet("World")';
    const interp = createInterpreter(source);
    interp.interpret();

    const env = (interp as any).globalEnv;
    const message = env.lookup('message') as XString;
    expect(message.type).toBe('STRING');
    expect(message.value).toBe('Hello, World');
  });

  it('should handle module caching (same module loaded once)', () => {
    // counter module has a mutable state
    const source = `
import "counter.xc"
let a = increment()
import "counter.xc"
let b = increment()
let c = getCounter()
`;
    const interp = createInterpreter(source);
    interp.interpret();

    const env = (interp as any).globalEnv;
    const c = env.lookup('c') as XNumber;
    // Counter should be 2 (incremented twice)
    // Since modules are cached, the same counter instance is reused
    expect(c.value).toBe(2);
  });

  it('should detect circular imports', () => {
    const source = 'import "circular_a.xc"\nlet a = funcA()';
    const interp = createInterpreter(source);
    expect(() => interp.interpret()).toThrow(/Circular import detected/);
  });

  it('should throw on non-existent module', () => {
    const source = 'import "nonexistent.xc"';
    const interp = createInterpreter(source);
    expect(() => interp.interpret()).toThrow(/Module not found/);
  });

  it('should throw on importing non-exported symbol', () => {
    const source = 'import { secret } from "math.xc"';
    const interp = createInterpreter(source);
    expect(() => interp.interpret()).toThrow(/not found in module/);
  });

  it('should export class', () => {
    const source = 'export class Point {\n  let x: Number\n  let y: Number\n  function init(x, y) {\n    this.x = x\n    this.y = y\n  }\n}';
    const interp = new Interpreter(source, {
      moduleMode: true,
      currentFile: resolve(fixturesPath, 'test.xc'),
    });
    interp.interpret();
    const exports = interp.getExports();
    const pointClass = exports.lookup('Point');
    expect(pointClass.type).toBe('CLASS');
  });
});