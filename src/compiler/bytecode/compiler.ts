import {
  Program, Statement, Expression, LetStatement, ExpressionStatement,
  FunctionDeclaration, FunctionExpression, ReturnStatement, IfStatement, WhileStatement,
  ForStatement, BlockStatement, InfixExpression, PrefixExpression, CallExpression,
  MemberExpression, IndexExpression, AssignmentExpression, Identifier, NumberLiteral,
  StringLiteral, BooleanLiteral, NullLiteral, ListLiteral, ObjectLiteral,
  RangeExpression, ClassDeclaration, NewExpression, ThisExpression,
  ImportStatement, ExportStatement,
} from '../parser/ast';
import { OpCode, Instruction, BytecodeChunk, CompiledFunction } from './opcodes';

/**
 * Bytecode Compiler
 *
 * Translates an AST (Program) into a stack-based bytecode instruction sequence.
 * Uses a constant pool for literal values and a name pool for identifiers.
 */
export class BytecodeCompiler {
  private chunk: BytecodeChunk = { instructions: [], constants: [], names: [] };
  /** Names that are local to the current function body (parameters + let declarations) */
  private locals: Set<string> = new Set();
  /** Nesting depth of function bodies (0 = top-level) */
  private functionDepth = 0;

  /**
   * Main entry point: compile an entire program AST to bytecode.
   */
  compile(program: Program): BytecodeChunk {
    this.chunk = { instructions: [], constants: [], names: [] };

    const len = program.body.length;
    for (let i = 0; i < len; i++) {
      const isLast = i === len - 1;
      this.compileStatement(program.body[i], isLast);
    }

    // Always end with HALT
    this.emit(OpCode.HALT, undefined, 0);

    return this.chunk;
  }

  /**
   * Compile a function body into a separate BytecodeChunk.
   * Used by MAKE_FUNCTION to create CompiledFunction entries in the constant pool.
   */
  private compileFunctionBody(params: string[], body: Statement[]): BytecodeChunk {
    const savedChunk = this.chunk;
    const savedLocals = this.locals;
    this.chunk = { instructions: [], constants: [], names: [] };
    this.locals = new Set(params);
    this.functionDepth++;

    // Register parameters as local variable names in the function's chunk
    for (const param of params) {
      this.addName(param);
    }

    for (const stmt of body) {
      this.compileStatement(stmt, true);
    }

    // Implicit return null at end of function body
    this.emit(OpCode.PUSH_NULL);
    this.emit(OpCode.RETURN);

    this.functionDepth--;
    const funcChunk = this.chunk;
    this.chunk = savedChunk;
    this.locals = savedLocals;
    return funcChunk;
  }

  // ─── Internal helpers ──────────────────────────────────────────

  private addConstant(value: unknown): number {
    const idx = this.chunk.constants.indexOf(value);
    if (idx !== -1) return idx;
    this.chunk.constants.push(value);
    return this.chunk.constants.length - 1;
  }

  private addName(name: string): number {
    const idx = this.chunk.names.indexOf(name);
    if (idx !== -1) return idx;
    this.chunk.names.push(name);
    return this.chunk.names.length - 1;
  }

  private emit(opcode: OpCode, operand?: number, line?: number): number {
    const idx = this.chunk.instructions.length;
    this.chunk.instructions.push({ opcode, operand, line: line ?? 0 });
    return idx;
  }

  /**
   * Emit a JUMP placeholder and return its index for later patching.
   */
  private emitJump(opcode: OpCode, line?: number): number {
    return this.emit(opcode, -1, line);
  }

  /**
   * Patch a previously emitted jump instruction to point to the current position.
   */
  private patchJump(jumpIndex: number): void {
    this.chunk.instructions[jumpIndex].operand = this.chunk.instructions.length;
  }

  /**
   * Get the line number from an AST node if available.
   * For now we use 0 as default; AST nodes don't carry line info yet.
   */
  private getLine(_node: Statement | Expression): number {
    return 0;
  }

  // ─── Statement compilation ────────────────────────────────────

  private compileStatement(stmt: Statement, isLast = false): void {
    const line = this.getLine(stmt);

    switch (stmt.kind) {
      case 'LetStatement':
        this.compileLetStatement(stmt, line);
        break;
      case 'ExpressionStatement':
        this.compileExpression(stmt.expression, line);
        // Only pop if NOT the last statement (leave result for HALT)
        if (!isLast) {
          this.emit(OpCode.POP, undefined, line);
        }
        break;
      case 'FunctionDeclaration':
        this.compileFunctionDeclaration(stmt, line);
        break;
      case 'ReturnStatement':
        this.compileReturnStatement(stmt, line);
        break;
      case 'IfStatement':
        this.compileIfStatement(stmt, line);
        break;
      case 'WhileStatement':
        this.compileWhileStatement(stmt, line);
        break;
      case 'ForStatement':
        this.compileForStatement(stmt, line);
        break;
      case 'BlockStatement':
        this.compileBlock(stmt.body, line);
        break;
      case 'ClassDeclaration':
        this.compileClassDeclaration(stmt, line);
        break;
      case 'ImportStatement':
        // Import is handled at module-load time; no-op in bytecode
        break;
      case 'ExportStatement':
        this.compileStatement(stmt.declaration);
        break;
    }
  }

  private compileBlock(statements: Statement[], line: number): void {
    for (const stmt of statements) {
      this.compileStatement(stmt);
    }
  }

  private compileLetStatement(stmt: LetStatement, line: number): void {
    this.compileExpression(stmt.value, line);
    const nameIdx = this.addName(stmt.name.value);

    if (this.functionDepth > 0) {
      // Inside a function: use local variable
      this.locals.add(stmt.name.value);
      this.emit(OpCode.STORE, nameIdx, line);
    } else {
      this.emit(OpCode.DEFINE_GLOBAL, nameIdx, line);
    }
  }

  private compileFunctionDeclaration(stmt: FunctionDeclaration, line: number): void {
    const bodyChunk = this.compileFunctionBody(
      stmt.params.map((p) => p.value),
      stmt.body,
    );
    const funcInfo: CompiledFunction = {
      name: stmt.name.value,
      params: stmt.params.map((p) => p.value),
      body: bodyChunk,
    };
    const constIdx = this.addConstant(funcInfo);
    this.emit(OpCode.MAKE_FUNCTION, constIdx, line);
    const nameIdx = this.addName(stmt.name.value);
    this.emit(OpCode.DEFINE_GLOBAL, nameIdx, line);
  }

  private compileReturnStatement(stmt: ReturnStatement, line: number): void {
    if (stmt.value) {
      this.compileExpression(stmt.value, line);
    } else {
      this.emit(OpCode.PUSH_NULL, undefined, line);
    }
    this.emit(OpCode.RETURN, undefined, line);
  }

  private compileIfStatement(stmt: IfStatement, line: number): void {
    // Condition
    this.compileExpression(stmt.condition, line);
    const jumpToElse = this.emitJump(OpCode.JUMP_IF_FALSE, line);

    // Consequence (if body)
    this.compileBlock(stmt.consequence, line);

    // Jump over else branch
    const jumpToEnd = this.emitJump(OpCode.JUMP, line);

    // Alternative (else body)
    this.patchJump(jumpToElse);
    if (stmt.alternative) {
      this.compileBlock(stmt.alternative, line);
    }

    this.patchJump(jumpToEnd);
  }

  private compileWhileStatement(stmt: WhileStatement, line: number): void {
    const loopStart = this.chunk.instructions.length;

    // Condition
    this.compileExpression(stmt.condition, line);
    const jumpOut = this.emitJump(OpCode.JUMP_IF_FALSE, line);

    // Body
    this.compileBlock(stmt.body, line);

    // Jump back to condition
    this.emit(OpCode.JUMP, loopStart, line);

    // Patch exit jump
    this.patchJump(jumpOut);
  }

  private compileForStatement(stmt: ForStatement, line: number): void {
    // Handle RangeExpression: for i in start..end { body }
    if (stmt.iterable.kind === 'RangeExpression') {
      const range = stmt.iterable;
      const varNameIdx = this.addName(stmt.variable.value);

      // let i = start
      this.compileExpression(range.start, line);
      this.emit(OpCode.DEFINE_GLOBAL, varNameIdx, line);

      // Compute end value and store in a temp
      const endName = `_end_${stmt.variable.value}`;
      const endNameIdx = this.addName(endName);
      this.compileExpression(range.end, line);
      this.emit(OpCode.DEFINE_GLOBAL, endNameIdx, line);

      const loopStart = this.chunk.instructions.length;

      // Check condition: i <= end
      this.emit(OpCode.LOAD_GLOBAL, varNameIdx, line);
      this.emit(OpCode.LOAD_GLOBAL, endNameIdx, line);
      this.emit(OpCode.LTE, undefined, line);
      const jumpOut = this.emitJump(OpCode.JUMP_IF_FALSE, line);

      // Body
      this.compileBlock(stmt.body, line);

      // Increment: i = i + 1
      this.emit(OpCode.LOAD_GLOBAL, varNameIdx, line);
      this.emit(OpCode.PUSH_CONST, this.addConstant(1), line);
      this.emit(OpCode.ADD, undefined, line);
      this.emit(OpCode.STORE_GLOBAL, varNameIdx, line);
      this.emit(OpCode.POP, undefined, line);

      // Jump back to condition
      this.emit(OpCode.JUMP, loopStart, line);

      // Patch exit jump
      this.patchJump(jumpOut);

      // Clean up temp end variable (just leave it)
      return;
    }

    // Handle list iteration: for i in listExpr { body }
    // Compile list expression
    this.compileExpression(stmt.iterable, line);

    // Store list reference in a temp
    const listTempName = `_list_${stmt.variable.value}`;
    const listTempIdx = this.addName(listTempName);
    this.emit(OpCode.DEFINE_GLOBAL, listTempIdx, line);

    // Initialize index counter
    const idxTempName = `_idx_${stmt.variable.value}`;
    const idxTempIdx = this.addName(idxTempName);
    this.emit(OpCode.PUSH_CONST, this.addConstant(0), line);
    this.emit(OpCode.DEFINE_GLOBAL, idxTempIdx, line);

    // Get list length
    const lenTempName = `_len_${stmt.variable.value}`;
    const lenTempIdx = this.addName(lenTempName);
    this.emit(OpCode.LOAD_GLOBAL, listTempIdx, line);
    this.emit(OpCode.PUSH_CONST, this.addConstant('length'), line);
    this.emit(OpCode.MEMBER_GET, undefined, line);
    this.emit(OpCode.DEFINE_GLOBAL, lenTempIdx, line);

    const loopStart = this.chunk.instructions.length;

    // Check: _idx < _len
    this.emit(OpCode.LOAD_GLOBAL, idxTempIdx, line);
    this.emit(OpCode.LOAD_GLOBAL, lenTempIdx, line);
    this.emit(OpCode.LT, undefined, line);
    const jumpOut = this.emitJump(OpCode.JUMP_IF_FALSE, line);

    // Set loop variable: i = _list[_idx]
    const varNameIdx = this.addName(stmt.variable.value);
    this.emit(OpCode.LOAD_GLOBAL, listTempIdx, line);
    this.emit(OpCode.LOAD_GLOBAL, idxTempIdx, line);
    this.emit(OpCode.INDEX_GET, undefined, line);
    this.emit(OpCode.DEFINE_GLOBAL, varNameIdx, line);

    // Body
    this.compileBlock(stmt.body, line);

    // Increment: _idx = _idx + 1
    this.emit(OpCode.LOAD_GLOBAL, idxTempIdx, line);
    this.emit(OpCode.PUSH_CONST, this.addConstant(1), line);
    this.emit(OpCode.ADD, undefined, line);
    this.emit(OpCode.STORE_GLOBAL, idxTempIdx, line);
    this.emit(OpCode.POP, undefined, line);

    // Jump back
    this.emit(OpCode.JUMP, loopStart, line);

    this.patchJump(jumpOut);
  }

  private compileClassDeclaration(stmt: ClassDeclaration, line: number): void {
    const className = stmt.name.value;
    const propNames = stmt.properties.map((p) => p.name.value);
    const methods = stmt.methods.map((m) => ({
      name: m.name.value,
      params: m.params.map((p) => p.value),
      body: this.compileFunctionBody(
        m.params.map((p) => p.value),
        m.body,
      ),
    }));

    const classInfo = {
      kind: 'VmClassInfo' as const,
      className,
      propNames,
      methods,
    };
    const constIdx = this.addConstant(classInfo);
    this.emit(OpCode.PUSH_CONST, constIdx, line);

    const nameIdx = this.addName(className);
    this.emit(OpCode.DEFINE_GLOBAL, nameIdx, line);
  }

  // ─── Expression compilation ───────────────────────────────────

  private compileExpression(expr: Expression, line?: number): void {
    const l = line ?? this.getLine(expr);

    switch (expr.kind) {
      case 'Identifier':
        this.compileIdentifier(expr, l);
        break;
      case 'NumberLiteral':
        this.compileNumberLiteral(expr, l);
        break;
      case 'StringLiteral':
        this.compileStringLiteral(expr, l);
        break;
      case 'BooleanLiteral':
        this.compileBooleanLiteral(expr, l);
        break;
      case 'NullLiteral':
        this.emit(OpCode.PUSH_NULL, undefined, l);
        break;
      case 'ListLiteral':
        this.compileListLiteral(expr, l);
        break;
      case 'ObjectLiteral':
        this.compileObjectLiteral(expr, l);
        break;
      case 'InfixExpression':
        this.compileInfixExpression(expr, l);
        break;
      case 'PrefixExpression':
        this.compilePrefixExpression(expr, l);
        break;
      case 'CallExpression':
        this.compileCallExpression(expr, l);
        break;
      case 'MemberExpression':
        this.compileMemberExpression(expr, l);
        break;
      case 'IndexExpression':
        this.compileIndexExpression(expr, l);
        break;
      case 'AssignmentExpression':
        this.compileAssignmentExpression(expr, l);
        break;
      case 'FunctionExpression':
        this.compileFunctionExpression(expr, l);
        break;
      case 'NewExpression':
        this.compileNewExpression(expr, l);
        break;
      case 'ThisExpression':
        this.compileThisExpression(l);
        break;
      case 'RangeExpression':
        // RangeExpression is only valid in for-loop iterable position,
        // but we handle it here for completeness
        this.compileExpression(expr.start, l);
        this.compileExpression(expr.end, l);
        break;
    }
  }

  private compileIdentifier(expr: Identifier, line: number): void {
    const nameIdx = this.addName(expr.value);
    if (this.locals.has(expr.value)) {
      this.emit(OpCode.LOAD, nameIdx, line);
    } else {
      this.emit(OpCode.LOAD_GLOBAL, nameIdx, line);
    }
  }

  private compileNumberLiteral(expr: NumberLiteral, line: number): void {
    const constIdx = this.addConstant(expr.value);
    this.emit(OpCode.PUSH_CONST, constIdx, line);
  }

  private compileStringLiteral(expr: StringLiteral, line: number): void {
    const constIdx = this.addConstant(expr.value);
    this.emit(OpCode.PUSH_CONST, constIdx, line);
  }

  private compileBooleanLiteral(expr: BooleanLiteral, line: number): void {
    if (expr.value) {
      this.emit(OpCode.PUSH_TRUE, undefined, line);
    } else {
      this.emit(OpCode.PUSH_FALSE, undefined, line);
    }
  }

  private compileListLiteral(expr: ListLiteral, line: number): void {
    for (const elem of expr.elements) {
      this.compileExpression(elem, line);
    }
    this.emit(OpCode.MAKE_LIST, expr.elements.length, line);
  }

  private compileObjectLiteral(expr: ObjectLiteral, line: number): void {
    const entries = Array.from(expr.properties.entries());
    for (const [key, value] of entries) {
      // Push key (as string constant) then value
      this.emit(OpCode.PUSH_CONST, this.addConstant(key), line);
      this.compileExpression(value, line);
    }
    this.emit(OpCode.MAKE_OBJECT, entries.length, line);
  }

  private compileInfixExpression(expr: InfixExpression, line: number): void {
    this.compileExpression(expr.left, line);
    this.compileExpression(expr.right, line);

    const opMap: Record<string, OpCode> = {
      '+': OpCode.ADD,
      '-': OpCode.SUB,
      '*': OpCode.MUL,
      '/': OpCode.DIV,
      '%': OpCode.MOD,
      '==': OpCode.EQ,
      '!=': OpCode.NEQ,
      '>': OpCode.GT,
      '<': OpCode.LT,
      '>=': OpCode.GTE,
      '<=': OpCode.LTE,
      '&&': OpCode.AND,
      '||': OpCode.OR,
    };

    const opcode = opMap[expr.operator];
    if (opcode !== undefined) {
      this.emit(opcode, undefined, line);
    } else {
      throw new Error(`Unknown infix operator: ${expr.operator}`);
    }
  }

  private compilePrefixExpression(expr: PrefixExpression, line: number): void {
    this.compileExpression(expr.right, line);

    switch (expr.operator) {
      case '-':
        this.emit(OpCode.NEG, undefined, line);
        break;
      case '!':
        this.emit(OpCode.NOT, undefined, line);
        break;
      default:
        throw new Error(`Unknown prefix operator: ${expr.operator}`);
    }
  }

  private compileCallExpression(expr: CallExpression, line: number): void {
    // Check if this is a builtin call like math.abs(...)
    if (expr.callee.kind === 'MemberExpression') {
      const memberExpr = expr.callee;
      // Compile the object (e.g., math module)
      this.compileExpression(memberExpr.object, line);
      // Push the method name as string
      this.emit(OpCode.PUSH_CONST, this.addConstant(memberExpr.property.value), line);
      // Get the method from the object
      this.emit(OpCode.MEMBER_GET, undefined, line);
      // Compile arguments
      for (const arg of expr.args) {
        this.compileExpression(arg, line);
      }
      // Call with arg count
      this.emit(OpCode.CALL, expr.args.length, line);
    } else {
      // Direct function call
      this.compileExpression(expr.callee, line);
      for (const arg of expr.args) {
        this.compileExpression(arg, line);
      }
      this.emit(OpCode.CALL, expr.args.length, line);
    }
  }

  private compileMemberExpression(expr: MemberExpression, line: number): void {
    this.compileExpression(expr.object, line);
    this.emit(OpCode.PUSH_CONST, this.addConstant(expr.property.value), line);
    this.emit(OpCode.MEMBER_GET, undefined, line);
  }

  private compileIndexExpression(expr: IndexExpression, line: number): void {
    this.compileExpression(expr.object, line);
    this.compileExpression(expr.index, line);
    this.emit(OpCode.INDEX_GET, undefined, line);
  }

  private compileAssignmentExpression(expr: AssignmentExpression, line: number): void {
    this.compileExpression(expr.value, line);

    if (expr.target.kind === 'Identifier') {
      const nameIdx = this.addName(expr.target.value);
      if (this.locals.has(expr.target.value)) {
        this.emit(OpCode.STORE, nameIdx, line);
      } else {
        this.emit(OpCode.STORE_GLOBAL, nameIdx, line);
      }
    } else if (expr.target.kind === 'MemberExpression') {
      // obj.prop = value
      this.compileExpression(expr.target.object, line);
      this.emit(OpCode.PUSH_CONST, this.addConstant(expr.target.property.value), line);
      // Stack: ... value obj propName
      // We need: ... obj propName value
      // DUP value and reorder... this is tricky with a pure stack.
      // Strategy: store value in a temp, then do member set
      // For now, use a simple approach: emit in different order
      throw new Error('Member assignment not yet supported in bytecode compiler');
    } else {
      throw new Error(`Invalid assignment target: ${expr.target.kind}`);
    }
  }

  private compileFunctionExpression(expr: FunctionExpression, line: number): void {
    const bodyChunk = this.compileFunctionBody(
      expr.params.map((p) => p.value),
      expr.body,
    );
    const funcInfo: CompiledFunction = {
      name: '<fn>',
      params: expr.params.map((p) => p.value),
      body: bodyChunk,
    };
    const constIdx = this.addConstant(funcInfo);
    this.emit(OpCode.MAKE_FUNCTION, constIdx, line);
  }

  private compileNewExpression(expr: NewExpression, line: number): void {
    // new ClassName(args...)
    // Stack: push args, LOAD_GLOBAL className, CALL argCount
    // The VM detects VmClassInfo/XClass and handles instantiation
    for (const arg of expr.args) {
      this.compileExpression(arg, line);
    }
    this.compileExpression(expr.className, line);
    this.emit(OpCode.CALL, expr.args.length, line);
  }

  private compileThisExpression(line: number): void {
    const nameIdx = this.addName('this');
    this.emit(OpCode.LOAD, nameIdx, line);
  }
}
