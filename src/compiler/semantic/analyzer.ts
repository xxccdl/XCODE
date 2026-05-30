import {
  Program, Statement, Expression, XType,
  LetStatement, ExpressionStatement, FunctionDeclaration, FunctionExpression,
  ReturnStatement, IfStatement, WhileStatement, ForStatement, BlockStatement,
  Identifier, NumberLiteral, StringLiteral, BooleanLiteral, NullLiteral,
  ListLiteral, InfixExpression, PrefixExpression, CallExpression,
  AssignmentExpression, MemberExpression,
  ClassDeclaration, NewExpression, ThisExpression, ImportStatement, ExportStatement,
} from '../parser/ast';

export interface CompilerError {
  message: string;
  line: number;
}

class TypeEnv {
  private variables: Map<string, XType> = new Map();
  private funcs: Map<string, { paramTypes: XType[]; returnType: XType }> = new Map();
  private types: Map<string, XType> = new Map();
  private parent: TypeEnv | null;

  constructor(parent?: TypeEnv) {
    this.parent = parent || null;
  }

  define(name: string, type: XType): void {
    this.variables.set(name, type);
  }

  defineFunc(name: string, paramTypes: XType[], returnType: XType): void {
    this.funcs.set(name, { paramTypes, returnType });
  }

  defineType(name: string, type: XType): void {
    this.types.set(name, type);
  }

  lookup(name: string): XType | undefined {
    if (this.variables.has(name)) return this.variables.get(name)!;
    if (this.parent) return this.parent.lookup(name);
    return undefined;
  }

  lookupFunc(name: string): { paramTypes: XType[]; returnType: XType } | undefined {
    if (this.funcs.has(name)) return this.funcs.get(name)!;
    if (this.parent) return this.parent.lookupFunc(name);
    return undefined;
  }

  lookupType(name: string): XType | undefined {
    if (this.types.has(name)) return this.types.get(name)!;
    if (this.parent) return this.parent.lookupType(name);
    return undefined;
  }

  child(): TypeEnv {
    return new TypeEnv(this);
  }
}

export class TypeChecker {
  private env: TypeEnv;
  private errors: CompilerError[] = [];

  constructor() {
    this.env = new TypeEnv();
  }

  check(program: Program): CompilerError[] {
    this.errors = [];
    this.env = new TypeEnv();

    // First pass: register all function signatures and class types
    for (const stmt of program.body) {
      if (stmt.kind === 'FunctionDeclaration') {
        this.registerFunction(stmt);
      } else if (stmt.kind === 'ClassDeclaration') {
        this.registerClass(stmt);
      }
    }

    // Second pass: check all statements
    for (const stmt of program.body) {
      this.checkStatement(stmt);
    }

    return this.errors;
  }

  private registerFunction(stmt: FunctionDeclaration): void {
    const paramTypes = stmt.params.map(p => p.typeAnnotation || { kind: 'AnyType' as const });
    const returnType = stmt.returnType || { kind: 'AnyType' as const };
    this.env.defineFunc(stmt.name.value, paramTypes, returnType);
  }

  private registerClass(stmt: ClassDeclaration): void {
    // Register the class name as a type
    const classType: XType = { kind: 'CustomType', name: stmt.name.value };
    this.env.defineType(stmt.name.value, classType);
    // Also define the class name as a value (the class constructor)
    this.env.define(stmt.name.value, classType);
  }

  private checkStatement(stmt: Statement): void {
    switch (stmt.kind) {
      case 'LetStatement': this.checkLetStatement(stmt); break;
      case 'ExpressionStatement': this.checkExpression(stmt.expression); break;
      case 'FunctionDeclaration': this.checkFunctionDeclaration(stmt); break;
      case 'ReturnStatement': this.checkReturnStatement(stmt); break;
      case 'IfStatement': this.checkIfStatement(stmt); break;
      case 'WhileStatement': this.checkWhileStatement(stmt); break;
      case 'ForStatement': this.checkForStatement(stmt); break;
      case 'BlockStatement': this.checkBlockStatement(stmt); break;
      case 'ClassDeclaration': this.checkClassDeclaration(stmt); break;
      case 'ImportStatement': break; // Imports are validated at runtime
      case 'ExportStatement': this.checkStatement(stmt.declaration); break;
    }
  }

  private checkLetStatement(stmt: LetStatement): void {
    const valueType = this.inferType(stmt.value);
    if (stmt.typeAnnotation) {
      if (!this.typesCompatible(stmt.typeAnnotation, valueType)) {
        this.errors.push({
          message: `Type mismatch: variable '${stmt.name.value}' declared as ${typeToString(stmt.typeAnnotation)}, but assigned value is ${typeToString(valueType)}`,
          line: 0,
        });
      }
    }
    // Record the variable type in the environment
    this.env.define(stmt.name.value, stmt.typeAnnotation || valueType);
  }

  private checkFunctionDeclaration(stmt: FunctionDeclaration): void {
    const savedEnv = this.env;
    this.env = this.env.child();

    // Define parameters in the function scope
    for (const param of stmt.params) {
      this.env.define(param.value, param.typeAnnotation || { kind: 'AnyType' as const });
    }

    // Store declared return type for return statement checking
    const declaredReturnType = stmt.returnType || { kind: 'AnyType' as const };

    // Check function body
    for (const bodyStmt of stmt.body) {
      this.checkStatementWithReturn(bodyStmt, declaredReturnType);
    }

    this.env = savedEnv;
  }

  private checkStatementWithReturn(stmt: Statement, expectedReturnType: XType): void {
    if (stmt.kind === 'ReturnStatement' && stmt.value) {
      const actualType = this.inferType(stmt.value);
      if (!this.typesCompatible(expectedReturnType, actualType)) {
        this.errors.push({
          message: `Function return type mismatch: expected ${typeToString(expectedReturnType)}, but got ${typeToString(actualType)}`,
          line: 0,
        });
      }
    } else if (stmt.kind === 'IfStatement') {
      this.checkExpression(stmt.condition);
      for (const s of stmt.consequence) this.checkStatementWithReturn(s, expectedReturnType);
      if (stmt.alternative) {
        for (const s of stmt.alternative) this.checkStatementWithReturn(s, expectedReturnType);
      }
    } else if (stmt.kind === 'WhileStatement') {
      this.checkExpression(stmt.condition);
      for (const s of stmt.body) this.checkStatementWithReturn(s, expectedReturnType);
    } else if (stmt.kind === 'ForStatement') {
      this.checkExpression(stmt.iterable);
      const loopEnv = this.env.child();
      const saved = this.env;
      this.env = loopEnv;
      this.env.define(stmt.variable.value, { kind: 'AnyType' as const });
      for (const s of stmt.body) this.checkStatementWithReturn(s, expectedReturnType);
      this.env = saved;
    } else if (stmt.kind === 'BlockStatement') {
      for (const s of stmt.body) this.checkStatementWithReturn(s, expectedReturnType);
    } else {
      this.checkStatement(stmt);
    }
  }

  private checkReturnStatement(stmt: ReturnStatement): void {
    if (stmt.value) {
      this.inferType(stmt.value);
    }
  }

  private checkIfStatement(stmt: IfStatement): void {
    this.checkExpression(stmt.condition);
    for (const s of stmt.consequence) this.checkStatement(s);
    if (stmt.alternative) {
      for (const s of stmt.alternative) this.checkStatement(s);
    }
  }

  private checkWhileStatement(stmt: WhileStatement): void {
    this.checkExpression(stmt.condition);
    for (const s of stmt.body) this.checkStatement(s);
  }

  private checkForStatement(stmt: ForStatement): void {
    this.checkExpression(stmt.iterable);
    const loopEnv = this.env.child();
    const saved = this.env;
    this.env = loopEnv;
    this.env.define(stmt.variable.value, { kind: 'AnyType' as const });
    for (const s of stmt.body) this.checkStatement(s);
    this.env = saved;
  }

  private checkBlockStatement(stmt: BlockStatement): void {
    const blockEnv = this.env.child();
    const saved = this.env;
    this.env = blockEnv;
    for (const s of stmt.body) this.checkStatement(s);
    this.env = saved;
  }

  private checkClassDeclaration(stmt: ClassDeclaration): void {
    // Validate class properties - they should not have conflicts
    const seen = new Set<string>();
    for (const prop of stmt.properties) {
      if (seen.has(prop.name.value)) {
        this.errors.push({
          message: `Duplicate property '${prop.name.value}' in class '${stmt.name.value}'`,
          line: 0,
        });
      }
      seen.add(prop.name.value);
    }

    // Validate methods
    const classType: XType = { kind: 'CustomType', name: stmt.name.value };
    const savedEnv = this.env;
    this.env = this.env.child();
    // Define 'this' in the class scope as the class type
    this.env.define('this', classType);

    for (const method of stmt.methods) {
      // Register method params and check body
      this.checkFunctionDeclaration(method);
    }

    this.env = savedEnv;
  }

  private checkExpression(expr: Expression, expectedType?: XType): void {
    // Currently validates type for specific expression cases
    if (expr.kind === 'CallExpression') {
      this.checkCallExpression(expr);
    }
    if (expectedType) {
      const actualType = this.inferType(expr);
      if (!this.typesCompatible(expectedType, actualType)) {
        this.errors.push({
          message: `Expression type mismatch: expected ${typeToString(expectedType)}, but got ${typeToString(actualType)}`,
          line: 0,
        });
      }
    } else {
      this.inferType(expr);
    }
  }

  private checkCallExpression(expr: CallExpression): void {
    if (expr.callee.kind === 'Identifier') {
      const funcInfo = this.env.lookupFunc(expr.callee.value);
      if (funcInfo) {
        for (let i = 0; i < expr.args.length; i++) {
          const argType = this.inferType(expr.args[i]);
          const paramType = funcInfo.paramTypes[i] || { kind: 'AnyType' as const };
          if (!this.typesCompatible(paramType, argType)) {
            this.errors.push({
              message: `Function '${expr.callee.value}' argument ${i + 1} type mismatch: expected ${typeToString(paramType)}, but got ${typeToString(argType)}`,
              line: 0,
            });
          }
        }
      }
    } else if (expr.callee.kind === 'MemberExpression') {
      // Instance method call or object method call - type-check args loosely
      for (const arg of expr.args) {
        this.inferType(arg);
      }
    }
  }

  inferType(expr: Expression): XType {
    switch (expr.kind) {
      case 'NumberLiteral': return { kind: 'NumberType' };
      case 'StringLiteral': return { kind: 'StringType' };
      case 'BooleanLiteral': return { kind: 'BooleanType' };
      case 'NullLiteral': return { kind: 'NullType' };
      case 'ListLiteral': {
        if (expr.elements.length > 0) {
          const elemType = this.inferType(expr.elements[0]);
          return { kind: 'ListType', elementType: elemType };
        }
        return { kind: 'ListType', elementType: { kind: 'AnyType' } };
      }
      case 'Identifier': {
        const lookup = this.env.lookup(expr.value);
        if (lookup) return lookup;
        // For builtins and functions, return AnyType
        return { kind: 'AnyType' };
      }
      case 'InfixExpression': {
        const leftType = this.inferType(expr.left);
        const rightType = this.inferType(expr.right);
        switch (expr.operator) {
          case '+':
            if (leftType.kind === 'StringType' || rightType.kind === 'StringType') {
              return { kind: 'StringType' };
            }
            return { kind: 'NumberType' };
          case '-': case '*': case '/': case '%':
            return { kind: 'NumberType' };
          case '==': case '!=': case '>': case '<': case '>=': case '<=':
          case '&&': case '||':
            return { kind: 'BooleanType' };
          default:
            return { kind: 'AnyType' };
        }
      }
      case 'PrefixExpression': {
        const rightType = this.inferType(expr.right);
        switch (expr.operator) {
          case '-': return { kind: 'NumberType' };
          case '!': return { kind: 'BooleanType' };
          default: return rightType;
        }
      }
      case 'CallExpression': {
        if (expr.callee.kind === 'Identifier') {
          const funcInfo = this.env.lookupFunc(expr.callee.value);
          if (funcInfo) return funcInfo.returnType;
        }
        return { kind: 'AnyType' };
      }
      case 'FunctionExpression': {
        if (expr.returnType) return expr.returnType;
        return { kind: 'FunctionType', paramTypes: [], returnType: { kind: 'AnyType' } };
      }
      case 'AssignmentExpression': {
        return this.inferType(expr.value);
      }
      case 'NewExpression': {
        // Return the custom type for the class
        return { kind: 'CustomType', name: expr.className.value };
      }
      case 'ThisExpression': {
        return this.env.lookup('this') || { kind: 'AnyType' };
      }
      case 'MemberExpression': {
        const objType = this.inferType(expr.object);
        if (objType.kind === 'CustomType') {
          // Accessing member of a class instance - return AnyType for now
          // In a full implementation, we'd look up the property type
          return { kind: 'AnyType' };
        }
        return { kind: 'AnyType' };
      }
      default:
        return { kind: 'AnyType' };
    }
  }

  typesCompatible(expected: XType, actual: XType): boolean {
    // AnyType accepts everything
    if (expected.kind === 'AnyType' || actual.kind === 'AnyType') return true;

    // Exact match
    if (expected.kind === actual.kind) {
      if (expected.kind === 'ListType' && actual.kind === 'ListType') {
        return this.typesCompatible(expected.elementType, actual.elementType);
      }
      if (expected.kind === 'CustomType' && actual.kind === 'CustomType') {
        return expected.name === actual.name;
      }
      return true;
    }

    // Allow null to be assigned to any reference type
    if (actual.kind === 'NullType') return true;

    return false;
  }
}

export function typeToString(t: XType): string {
  switch (t.kind) {
    case 'NumberType': return 'Number';
    case 'StringType': return 'String';
    case 'BooleanType': return 'Boolean';
    case 'NullType': return 'Null';
    case 'AnyType': return 'Any';
    case 'ListType': return `List<${typeToString(t.elementType)}>`;
    case 'ObjectType': return 'Object';
    case 'FunctionType':
      return `(${t.paramTypes.map(typeToString).join(', ')}) => ${typeToString(t.returnType)}`;
    case 'CustomType': return t.name;
  }
}