import { Parser } from '../parser/parser';
import { Program, Statement, Expression, LetStatement, ExpressionStatement,
  FunctionDeclaration, FunctionExpression, ReturnStatement, IfStatement, WhileStatement,
  ForStatement, BlockStatement, InfixExpression, PrefixExpression, CallExpression, MemberExpression,
  IndexExpression, AssignmentExpression, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, NullLiteral, ListLiteral, ObjectLiteral, RangeExpression,
  ClassDeclaration, NewExpression, ThisExpression, ImportStatement, ExportStatement,
  XType } from '../parser/ast';
import { RuntimeValue, XNumber, XString, XBoolean, XNull, XList, XObject,
  XFunction, XBuiltinFunction, XClass, XInstance, ValueType, isTruthy, valuesEqual } from '../../runtime/values';
import { Environment } from '../../runtime/environment';
import { registerBuiltins } from '../../runtime/builtins/index';
import { typeToString } from '../semantic/analyzer';
import { ModuleSystem } from '../../runtime/module';
import { Optimizer } from '../optimizer/optimizer';
import { BytecodeCompiler } from '../bytecode/compiler';
import { VM } from '../bytecode/vm';

export interface InterpreterOptions {
  moduleMode?: boolean;
  currentFile?: string;
  moduleSystem?: ModuleSystem;
  optimize?: boolean;
  /** Use bytecode VM internally instead of tree-walking interpreter */
  vm?: boolean;
}

export class Interpreter {
  private globalEnv: Environment;
  private env: Environment;
  private parser: Parser;
  private program: Program;
  private moduleMode: boolean;
  private currentFile: string | null;
  private moduleSystem: ModuleSystem | null;
  private exportedSymbols: Set<string> = new Set();
  private useVM: boolean;

  constructor(source: string, options?: InterpreterOptions) {
    this.moduleMode = options?.moduleMode ?? false;
    this.currentFile = options?.currentFile ?? null;
    this.moduleSystem = options?.moduleSystem ?? null;
    this.useVM = options?.vm ?? false;
    this.parser = new Parser(source);
    this.program = this.parser.parse();
    if (options?.optimize !== false) {
      const optimizer = new Optimizer();
      this.program = optimizer.optimize(this.program);
    }
    this.globalEnv = new Environment();
    this.env = this.globalEnv;
    registerBuiltins(this.globalEnv);
  }

  interpret(): RuntimeValue {
    // Use bytecode VM if enabled
    if (this.useVM) {
      const compiler = new BytecodeCompiler();
      const chunk = compiler.compile(this.program);
      const vm = new VM();
      return vm.execute(chunk);
    }

    let result: RuntimeValue = new XNull();
    for (const stmt of this.program.body) {
      result = this.evalStatement(stmt);
    }
    return result;
  }

  interpretExpression(): RuntimeValue {
    if (this.program.body.length === 0) return new XNull();
    const stmt = this.program.body[0];
    if (stmt.kind === 'LetStatement') return this.evalExpression(stmt.value);
    if (stmt.kind === 'ExpressionStatement') return this.evalExpression(stmt.expression);
    return this.evalStatement(stmt);
  }

  private evalStatement(stmt: Statement): RuntimeValue {
    switch (stmt.kind) {
      case 'LetStatement': {
        const value = this.evalExpression(stmt.value);
        // Runtime type validation if type annotation is present
        if (stmt.typeAnnotation) {
          this.validateType(value, stmt.typeAnnotation, stmt.name.value);
        }
        this.env.define(stmt.name.value, value);
        return value;
      }
      case 'ExpressionStatement': return this.evalExpression(stmt.expression);
      case 'BlockStatement': return this.evalBlock(stmt.body);
      case 'FunctionDeclaration': {
        const fn = new XFunction(stmt.name.value, stmt.params.map(p => p.value), stmt.body, this.env);
        this.env.define(stmt.name.value, fn);
        return fn;
      }
      case 'ReturnStatement': return stmt.value ? this.evalExpression(stmt.value) : new XNull();
      case 'IfStatement': {
        if (isTruthy(this.evalExpression(stmt.condition))) {
          return this.evalBlock(stmt.consequence);
        } else if (stmt.alternative) {
          return this.evalBlock(stmt.alternative);
        }
        return new XNull();
      }
      case 'WhileStatement': {
        let result: RuntimeValue = new XNull();
        while (isTruthy(this.evalExpression(stmt.condition))) {
          result = this.evalBlock(stmt.body);
        }
        return result;
      }
      case 'ForStatement': {
        const iterable = this.evalExpression(stmt.iterable);
        let result: RuntimeValue = new XNull();
        if (iterable instanceof XList) {
          for (const elem of iterable.elements) {
            const loopEnv = new Environment(this.env);
            const prev = this.env; this.env = loopEnv;
            this.env.define(stmt.variable.value, elem);
            result = this.evalBlock(stmt.body);
            this.env = prev;
          }
        } else if (stmt.iterable.kind === 'RangeExpression') {
          const range = stmt.iterable;
          const start = (this.evalExpression(range.start) as XNumber).value;
          const end = (this.evalExpression(range.end) as XNumber).value;
          for (let i = start; i <= end; i++) {
            const loopEnv = new Environment(this.env);
            const prev = this.env; this.env = loopEnv;
            this.env.define(stmt.variable.value, new XNumber(i));
            result = this.evalBlock(stmt.body);
            this.env = prev;
          }
        }
        return result;
      }
      case 'ClassDeclaration': {
        const propMap = new Map<string, XType | null>();
        for (const prop of stmt.properties) {
          propMap.set(prop.name.value, prop.typeAnnotation || null);
        }

        const methodMap = new Map<string, XFunction>();
        // Create methods with the current environment as closure
        // 'this' will be bound at call time
        for (const method of stmt.methods) {
          const fn = new XFunction(
            method.name.value,
            method.params.map(p => p.value),
            method.body,
            this.env,
          );
          methodMap.set(method.name.value, fn);
        }

        const klass = new XClass(stmt.name.value, propMap, methodMap);
        this.env.define(stmt.name.value, klass);
        return klass;
      }
      case 'ImportStatement': {
        if (!this.moduleSystem) {
          throw new Error('Module system not available for import statement');
        }
        const modulePath = this.moduleSystem.resolvePath(stmt.source, this.currentFile || '');
        const moduleEnv = this.moduleSystem.loadModule(stmt.source, this.currentFile || '');

        if (stmt.symbols === null) {
          // Wildcard import: copy all exported symbols to current environment
          for (const [name, value] of moduleEnv.getLocalEntries()) {
            this.env.define(name, value);
          }
        } else {
          // Named import: copy only specified symbols
          for (const sym of stmt.symbols) {
            try {
              const value = moduleEnv.lookup(sym.value);
              this.env.define(sym.value, value);
            } catch {
              throw new Error(`Imported symbol '${sym.value}' not found in module '${stmt.source}'`);
            }
          }
        }

        void modulePath; // suppress unused warning for the resolved path
        return new XNull();
      }
      case 'ExportStatement': {
        const result = this.evalStatement(stmt.declaration);
        // Mark the declaration as exported
        if (stmt.declaration.kind === 'LetStatement') {
          this.exportedSymbols.add(stmt.declaration.name.value);
        } else if (stmt.declaration.kind === 'FunctionDeclaration') {
          this.exportedSymbols.add(stmt.declaration.name.value);
        } else if (stmt.declaration.kind === 'ClassDeclaration') {
          this.exportedSymbols.add(stmt.declaration.name.value);
        }
        return result;
      }
      default: return new XNull();
    }
  }

  private evalBlock(stmts: Statement[]): RuntimeValue {
    const blockEnv = new Environment(this.env);
    const prevEnv = this.env;
    this.env = blockEnv;
    let result: RuntimeValue = new XNull();
    for (const stmt of stmts) {
      result = this.evalStatement(stmt);
    }
    this.env = prevEnv;
    return result;
  }

  /**
   * Map a RuntimeValue to its corresponding XType at runtime.
   */
  private runtimeTypeOf(value: RuntimeValue): string {
    if (value instanceof XNumber) return 'Number';
    if (value instanceof XString) return 'String';
    if (value instanceof XBoolean) return 'Boolean';
    if (value instanceof XNull) return 'Null';
    if (value instanceof XList) return 'List';
    if (value instanceof XObject) return 'Object';
    if (value instanceof XInstance) return value.klass.name;
    if (value instanceof XClass) return 'Class';
    if (value instanceof XFunction || value instanceof XBuiltinFunction) return 'Function';
    return 'Any';
  }

  /**
   * Validate that a runtime value matches the declared type annotation.
   * Throws a descriptive error if there is a type mismatch.
   */
  private validateType(value: RuntimeValue, typeAnnotation: XType, varName: string): void {
    const actualTypeName = this.runtimeTypeOf(value);

    // Null is assignable to any annotated type
    if (value instanceof XNull) return;

    const isCompatible = (expected: XType, actual: string): boolean => {
      if (expected.kind === 'AnyType') return true;
      switch (expected.kind) {
        case 'NumberType': return actual === 'Number';
        case 'StringType': return actual === 'String';
        case 'BooleanType': return actual === 'Boolean';
        case 'NullType': return actual === 'Null';
        case 'ListType': return actual === 'List';
        case 'ObjectType': return actual === 'Object';
        case 'FunctionType': return actual === 'Function';
        case 'CustomType':
          // Custom types match their class name
          return actual === expected.name || actual === 'Object';
      }
    };

    if (!isCompatible(typeAnnotation, actualTypeName)) {
      throw new Error(
        `Runtime type error: variable '${varName}' declared as ${typeToString(typeAnnotation)}, but assigned value is of type ${actualTypeName}`
      );
    }
  }

  private evalExpression(expr: Expression): RuntimeValue {
    switch (expr.kind) {
      case 'Identifier': return this.env.lookup(expr.value);
      case 'NumberLiteral': return new XNumber(expr.value);
      case 'StringLiteral': return new XString(expr.value);
      case 'BooleanLiteral': return new XBoolean(expr.value);
      case 'NullLiteral': return new XNull();
      case 'ListLiteral': return new XList(expr.elements.map(e => this.evalExpression(e)));
      case 'ObjectLiteral': {
        const props = new Map<string, RuntimeValue>();
        expr.properties.forEach((v, k) => props.set(k, this.evalExpression(v)));
        return new XObject(props);
      }
      case 'InfixExpression': return this.evalInfix(expr);
      case 'PrefixExpression': return this.evalPrefix(expr);
      case 'CallExpression': return this.evalCall(expr);
      case 'MemberExpression': {
        const obj = this.evalExpression(expr.object);
        if (obj instanceof XInstance) {
          // Check fields first
          if (obj.fields.has(expr.property.value)) {
            return obj.fields.get(expr.property.value)!;
          }
          // Then check methods on the class
          if (obj.klass.methods.has(expr.property.value)) {
            return obj.klass.methods.get(expr.property.value)!;
          }
          return new XNull();
        }
        if (obj instanceof XObject) return obj.properties.get(expr.property.value) || new XNull();
        throw new Error(`Cannot access property of ${obj.type}`);
      }
      case 'IndexExpression': {
        const obj = this.evalExpression(expr.object);
        const idx = this.evalExpression(expr.index);
        if (obj instanceof XList && idx instanceof XNumber) {
          return obj.elements[idx.value] || new XNull();
        }
        if (obj instanceof XString && idx instanceof XNumber) {
          return new XString(obj.value[idx.value]);
        }
        return new XNull();
      }
      case 'AssignmentExpression': {
        const value = this.evalExpression(expr.value);
        if (expr.target.kind === 'Identifier') {
          this.env.assign(expr.target.value, value);
        } else if (expr.target.kind === 'MemberExpression') {
          const obj = this.evalExpression(expr.target.object);
          if (obj instanceof XInstance) {
            obj.fields.set(expr.target.property.value, value);
          } else if (obj instanceof XObject) {
            obj.properties.set(expr.target.property.value, value);
          } else {
            throw new Error(`Cannot assign property of ${obj.type}`);
          }
        } else {
          throw new Error(`Invalid assignment target: ${expr.target.kind}`);
        }
        return value;
      }
      case 'FunctionExpression': {
        return new XFunction('<fn>', expr.params.map(p => p.value), expr.body, this.env);
      }
      case 'NewExpression': {
        const klass = this.env.lookup(expr.className.value);
        if (!(klass instanceof XClass)) {
          throw new Error(`'${expr.className.value}' is not a class`);
        }

        // Create instance with null-initialized fields
        const fields = new Map<string, RuntimeValue>();
        for (const [propName] of klass.properties) {
          fields.set(propName, new XNull());
        }

        const instance = new XInstance(klass, fields);

        // Call init constructor if defined
        const initMethod = klass.methods.get('init');
        if (initMethod) {
          const args = expr.args.map(a => this.evalExpression(a));

          const fnEnv = new Environment(initMethod.closure);
          fnEnv.define('this', instance);
          initMethod.params.forEach((p, i) => fnEnv.define(p, args[i] || new XNull()));

          const prevEnv = this.env;
          this.env = fnEnv;
          for (const s of initMethod.body) { this.evalStatement(s); }
          this.env = prevEnv;
        }

        return instance;
      }
      case 'ThisExpression': {
        return this.env.lookup('this');
      }
      default: return new XNull();
    }
  }

  private evalInfix(expr: InfixExpression): RuntimeValue {
    const left = this.evalExpression(expr.left);
    const right = this.evalExpression(expr.right);
    const lv = (left as any).value;
    const rv = (right as any).value;
    switch (expr.operator) {
      case '+': return typeof lv === 'string' || typeof rv === 'string'
        ? new XString(String(lv) + String(rv)) : new XNumber(Number(lv) + Number(rv));
      case '-': return new XNumber(Number(lv) - Number(rv));
      case '*': return new XNumber(Number(lv) * Number(rv));
      case '/': return new XNumber(Number(lv) / Number(rv));
      case '%': return new XNumber(Number(lv) % Number(rv));
      case '==': return new XBoolean(valuesEqual(left, right));
      case '!=': return new XBoolean(!valuesEqual(left, right));
      case '>': return new XBoolean(Number(lv) > Number(rv));
      case '<': return new XBoolean(Number(lv) < Number(rv));
      case '>=': return new XBoolean(Number(lv) >= Number(rv));
      case '<=': return new XBoolean(Number(lv) <= Number(rv));
      case '&&': return new XBoolean(isTruthy(left) && isTruthy(right));
      case '||': return new XBoolean(isTruthy(left) || isTruthy(right));
      default: return new XNull();
    }
  }

  private evalPrefix(expr: PrefixExpression): RuntimeValue {
    const right = this.evalExpression(expr.right);
    switch (expr.operator) {
      case '-': return new XNumber(-(right as XNumber).value);
      case '!': return new XBoolean(!isTruthy(right));
      default: return new XNull();
    }
  }

  private evalCall(expr: CallExpression): RuntimeValue {
    let callee: RuntimeValue;
    let thisInstance: XInstance | null = null;

    if (expr.callee.kind === 'MemberExpression') {
      const obj = this.evalExpression(expr.callee.object);
      if (obj instanceof XInstance) {
        // Method call on instance - save reference for 'this' binding
        thisInstance = obj;
        if (obj.fields.has(expr.callee.property.value)) {
          callee = obj.fields.get(expr.callee.property.value)!;
        } else if (obj.klass.methods.has(expr.callee.property.value)) {
          callee = obj.klass.methods.get(expr.callee.property.value)!;
        } else {
          throw new Error(`Property or method '${expr.callee.property.value}' not found on instance`);
        }
      } else if (obj instanceof XObject) {
        callee = obj.properties.get(expr.callee.property.value) || new XNull();
      } else {
        throw new Error(`Cannot call method on ${obj.type}`);
      }
    } else {
      callee = this.evalExpression(expr.callee);
    }

    const args = expr.args.map(a => this.evalExpression(a));
    if (callee instanceof XBuiltinFunction) return callee.fn(args, this.env);
    if (callee instanceof XFunction) {
      const fnEnv = new Environment(callee.closure);
      // Bind 'this' if this is an instance method call
      if (thisInstance) {
        fnEnv.define('this', thisInstance);
      }
      callee.params.forEach((p, i) => fnEnv.define(p, args[i] || new XNull()));
      const prevEnv = this.env;
      this.env = fnEnv;
      let result: RuntimeValue = new XNull();
      for (const s of callee.body) { result = this.evalStatement(s); }
      this.env = prevEnv;
      return result;
    }
    throw new Error(`Not callable: ${callee.type}`);
  }

  /**
   * Get the exported symbols as an Environment.
   * Only meaningful when moduleMode is true.
   */
  getExports(): Environment {
    const exportEnv = new Environment();
    for (const symbol of this.exportedSymbols) {
      exportEnv.define(symbol, this.globalEnv.lookup(symbol));
    }
    return exportEnv;
  }
}