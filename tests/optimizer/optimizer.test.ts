import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { Optimizer } from '../../src/compiler/optimizer/optimizer';
import {
  NumberLiteral, BooleanLiteral, StringLiteral, InfixExpression,
  LetStatement, IfStatement, WhileStatement, BlockStatement,
  ExpressionStatement, PrefixExpression,
} from '../../src/compiler/parser/ast';

function parseAndOptimize(source: string) {
  const program = new Parser(source).parse();
  const optimizer = new Optimizer();
  return { program: optimizer.optimize(program), changes: optimizer.getChanges() };
}

describe('Optimizer - Constant Folding', () => {
  it('1 + 2 → 3', () => {
    const { program, changes } = parseAndOptimize('let x = 1 + 2');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.kind).toBe('LetStatement');
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(3);
  });

  it('2 * 3 → 6', () => {
    const { program } = parseAndOptimize('let x = 2 * 3');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(6);
  });

  it('"a" + "b" → "ab"', () => {
    const { program } = parseAndOptimize('let x = "a" + "b"');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('StringLiteral');
    expect((stmt.value as StringLiteral).value).toBe('ab');
  });

  it('10 - 3 → 7', () => {
    const { program } = parseAndOptimize('let x = 10 - 3');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(7);
  });

  it('8 / 2 → 4', () => {
    const { program } = parseAndOptimize('let x = 8 / 2');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(4);
  });

  it('10 % 3 → 1', () => {
    const { program } = parseAndOptimize('let x = 10 % 3');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(1);
  });

  it('3 > 1 → true', () => {
    const { program } = parseAndOptimize('let x = 3 > 1');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('1 > 3 → false', () => {
    const { program } = parseAndOptimize('let x = 1 > 3');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(false);
  });

  it('5 < 10 → true', () => {
    const { program } = parseAndOptimize('let x = 5 < 10');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('5 >= 5 → true', () => {
    const { program } = parseAndOptimize('let x = 5 >= 5');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('5 <= 4 → false', () => {
    const { program } = parseAndOptimize('let x = 5 <= 4');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(false);
  });

  it('3 == 3 → true', () => {
    const { program } = parseAndOptimize('let x = 3 == 3');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('3 != 4 → true', () => {
    const { program } = parseAndOptimize('let x = 3 != 4');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });
});

describe('Optimizer - Boolean Logic', () => {
  it('true && false → false', () => {
    const { program, changes } = parseAndOptimize('let x = true && false');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(false);
  });

  it('true && true → true', () => {
    const { program } = parseAndOptimize('let x = true && true');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('false || true → true', () => {
    const { program } = parseAndOptimize('let x = false || true');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('false || false → false', () => {
    const { program } = parseAndOptimize('let x = false || false');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(false);
  });

  it('!true → false', () => {
    const { program, changes } = parseAndOptimize('let x = !true');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(false);
  });

  it('!false → true', () => {
    const { program } = parseAndOptimize('let x = !false');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('-5 → -5 (prefix number negation)', () => {
    const { program } = parseAndOptimize('let x = -5');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(-5);
  });
});

describe('Optimizer - Short-Circuit', () => {
  it('true || x → true', () => {
    const { program, changes } = parseAndOptimize('let x = true || y');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('false && y → false', () => {
    const { program, changes } = parseAndOptimize('let x = false && y');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(false);
  });

  it('true && y → y (pass through right operand)', () => {
    const { program, changes } = parseAndOptimize('let x = true && y');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    // The right operand 'y' should pass through as Identifier
    expect(stmt.value.kind).toBe('Identifier');
  });

  it('false || y → y (pass through right operand)', () => {
    const { program, changes } = parseAndOptimize('let x = false || y');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('Identifier');
    expect((stmt.value as any).value).toBe('y');
  });
});

describe('Optimizer - Dead Code Elimination', () => {
  it('while false { ... } → removed', () => {
    const source = 'let x = 1\n' +
      'while false {\n' +
      '  x = x + 1\n' +
      '}';
    const { program, changes } = parseAndOptimize(source);
    expect(changes).toBeGreaterThanOrEqual(1);
    // After optimization, the while(false) should be gone
    const hasWhile = program.body.some(s => s.kind === 'WhileStatement');
    expect(hasWhile).toBe(false);
    // Only the let statement should remain
    expect(program.body.length).toBe(1);
    expect(program.body[0].kind).toBe('LetStatement');
  });

  it('if false { ... } with no else → removed', () => {
    const source = 'let x = 1\n' +
      'if false {\n' +
      '  x = 2\n' +
      '}';
    const { program, changes } = parseAndOptimize(source);
    expect(changes).toBeGreaterThanOrEqual(1);
    // The if(false) should be removed entirely
    const hasIf = program.body.some(s => s.kind === 'IfStatement');
    expect(hasIf).toBe(false);
    expect(program.body.length).toBe(1);
  });

  it('if 1 > 3 { ... } → removed (constant false condition)', () => {
    const source = 'let x = 1\n' +
      'if 1 > 3 {\n' +
      '  x = 2\n' +
      '}';
    const { program } = parseAndOptimize(source);
    const hasIf = program.body.some(s => s.kind === 'IfStatement');
    expect(hasIf).toBe(false);
  });
});

describe('Optimizer - If with Constant Condition', () => {
  it('if true { x = 1 } → block with x = 1', () => {
    const source = 'if true {\n  let y = 42\n}';
    const { program, changes } = parseAndOptimize(source);
    expect(changes).toBeGreaterThanOrEqual(1);
    // Should unwrap to a BlockStatement
    expect(program.body.length).toBe(1);
    expect(program.body[0].kind).toBe('BlockStatement');
    const block = program.body[0] as BlockStatement;
    expect(block.body.length).toBe(1);
    expect(block.body[0].kind).toBe('LetStatement');
  });

  it('if false { ... } else { let y = 1 } → block with let y = 1', () => {
    const source = 'if false {\n  let x = 1\n} else {\n  let y = 2\n}';
    const { program, changes } = parseAndOptimize(source);
    expect(changes).toBeGreaterThanOrEqual(1);
    expect(program.body.length).toBe(1);
    expect(program.body[0].kind).toBe('BlockStatement');
    const block = program.body[0] as BlockStatement;
    expect(block.body.length).toBe(1);
    expect(block.body[0].kind).toBe('LetStatement');
    expect((block.body[0] as LetStatement).name.value).toBe('y');
  });
});

describe('Optimizer - Nested Expressions', () => {
  it('(1 + 2) * 3 → 9', () => {
    const { program, changes } = parseAndOptimize('let x = (1 + 2) * 3');
    expect(changes).toBeGreaterThanOrEqual(1);
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(9);
  });

  it('4 * (2 + 3) → 20', () => {
    const { program } = parseAndOptimize('let x = 4 * (2 + 3)');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(20);
  });

  it('(10 - 2) / (3 + 1) → 2', () => {
    const { program } = parseAndOptimize('let x = (10 - 2) / (3 + 1)');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('NumberLiteral');
    expect((stmt.value as NumberLiteral).value).toBe(2);
  });

  it('(3 > 1) && (2 < 5) → true', () => {
    const { program } = parseAndOptimize('let x = (3 > 1) && (2 < 5)');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  it('!(5 < 3) → true (negated comparison)', () => {
    const { program } = parseAndOptimize('let x = !(5 < 3)');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('BooleanLiteral');
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });
});

describe('Optimizer - Changes Tracking', () => {
  it('should track 0 changes for code with no optimization opportunities', () => {
    const { changes } = parseAndOptimize('let x = a + b');
    // a + b cannot be folded because they are identifiers, not literals
    // But the LetStatement value is reassigned via optimizeExpression which returns the same InfixExpression
    // Since no folding happens, changes should be 0
    expect(changes).toBe(0);
  });

  it('should track at least 1 change for foldable expression', () => {
    const { changes } = parseAndOptimize('let x = 1 + 2');
    expect(changes).toBeGreaterThanOrEqual(1);
  });

  it('should track multiple changes for multiple foldable expressions', () => {
    const { changes } = parseAndOptimize('let x = 1 + 2\nlet y = 3 * 4');
    expect(changes).toBeGreaterThanOrEqual(2);
  });

  it('should track changes for while(false) dead code elimination', () => {
    const { changes } = parseAndOptimize('while false { let x = 1 }');
    expect(changes).toBeGreaterThanOrEqual(1);
  });

  it('should track changes for if constant condition', () => {
    const { changes } = parseAndOptimize('if true { let x = 1 }');
    expect(changes).toBeGreaterThanOrEqual(1);
  });
});

describe('Optimizer - Edge Cases', () => {
  it('should handle empty program', () => {
    const { program, changes } = parseAndOptimize('');
    expect(program.body).toHaveLength(0);
    expect(changes).toBe(0);
  });

  it('should handle expression statement', () => {
    const { program } = parseAndOptimize('1 + 2');
    const stmt = program.body[0] as ExpressionStatement;
    expect(stmt.expression.kind).toBe('NumberLiteral');
    expect((stmt.expression as NumberLiteral).value).toBe(3);
  });

  it('should handle function body optimization', () => {
    const source = 'function f() {\n  let x = 1 + 2\n  return x\n}';
    const { program } = parseAndOptimize(source);
    const fn = program.body[0] as any;
    expect(fn.kind).toBe('FunctionDeclaration');
    // The first statement in the function body should have folded constant
    const firstStmt = fn.body[0] as LetStatement;
    expect(firstStmt.value.kind).toBe('NumberLiteral');
    expect((firstStmt.value as NumberLiteral).value).toBe(3);
  });

  it('should optimize return statement value', () => {
    const source = 'function f() {\n  return 1 + 2\n}';
    const { program } = parseAndOptimize(source);
    const fn = program.body[0] as any;
    const retStmt = fn.body[0];
    expect(retStmt.kind).toBe('ReturnStatement');
    expect(retStmt.value.kind).toBe('NumberLiteral');
    expect(retStmt.value.value).toBe(3);
  });

  it('should optimize expressions in list literals', () => {
    const { program } = parseAndOptimize('let x = [1 + 2, 3 * 4]');
    const stmt = program.body[0] as LetStatement;
    expect(stmt.value.kind).toBe('ListLiteral');
    const list = stmt.value as any;
    expect(list.elements[0].kind).toBe('NumberLiteral');
    expect(list.elements[0].value).toBe(3);
    expect(list.elements[1].kind).toBe('NumberLiteral');
    expect(list.elements[1].value).toBe(12);
  });

  it('should optimize call expression arguments', () => {
    const { program } = parseAndOptimize('print(1 + 2, "a" + "b")');
    const stmt = program.body[0] as ExpressionStatement;
    expect(stmt.expression.kind).toBe('CallExpression');
    const call = stmt.expression as any;
    expect(call.args[0].kind).toBe('NumberLiteral');
    expect(call.args[0].value).toBe(3);
    expect(call.args[1].kind).toBe('StringLiteral');
    expect(call.args[1].value).toBe('ab');
  });
});
