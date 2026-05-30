import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { BytecodeCompiler } from '../../src/compiler/bytecode/compiler';
import { OpCode } from '../../src/compiler/bytecode/opcodes';

function compile(source: string) {
  const program = new Parser(source).parse();
  return new BytecodeCompiler().compile(program);
}

/**
 * Helper: find instructions matching a sequence of opcodes (ignoring operands).
 */
function hasOpcodeSequence(actualOpcodes: OpCode[], expected: OpCode[]): boolean {
  if (actualOpcodes.length < expected.length) return false;
  for (let i = 0; i <= actualOpcodes.length - expected.length; i++) {
    let match = true;
    for (let j = 0; j < expected.length; j++) {
      if (actualOpcodes[i + j] !== expected[j]) { match = false; break; }
    }
    if (match) return true;
  }
  return false;
}

describe('BytecodeCompiler', () => {
  it('should compile number literal', () => {
    const chunk = compile('42');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.PUSH_CONST);
    expect(chunk.constants).toContain(42);
  });

  it('should compile string literal', () => {
    const chunk = compile('"hello"');
    expect(chunk.constants).toContain('hello');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.PUSH_CONST);
  });

  it('should compile boolean literals', () => {
    const chunkTrue = compile('true');
    expect(chunkTrue.instructions.map((i) => i.opcode)).toContain(OpCode.PUSH_TRUE);

    const chunkFalse = compile('false');
    expect(chunkFalse.instructions.map((i) => i.opcode)).toContain(OpCode.PUSH_FALSE);
  });

  it('should compile null literal', () => {
    const chunk = compile('null');
    expect(chunk.instructions.map((i) => i.opcode)).toContain(OpCode.PUSH_NULL);
  });

  it('should compile simple expression 1 + 2', () => {
    const chunk = compile('1 + 2');
    const codes = chunk.instructions.map((i) => i.opcode);
    // Expected: PUSH_CONST 1, PUSH_CONST 2, ADD, POP, HALT
    expect(codes).toContain(OpCode.ADD);
    expect(chunk.constants).toContain(1);
    expect(chunk.constants).toContain(2);
    expect(hasOpcodeSequence(codes, [OpCode.PUSH_CONST, OpCode.PUSH_CONST, OpCode.ADD])).toBe(true);
  });

  it('should compile arithmetic with correct operator ops', () => {
    // 3 * 4 + 2  ->  (3 * 4) + 2
    const chunk = compile('3 * 4 + 2');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(hasOpcodeSequence(codes, [OpCode.PUSH_CONST, OpCode.PUSH_CONST, OpCode.MUL])).toBe(true);
    expect(hasOpcodeSequence(codes, [OpCode.PUSH_CONST, OpCode.ADD])).toBe(true);
  });

  it('should compile comparison', () => {
    const chunk = compile('5 > 3');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.GT);
  });

  it('should compile logic operators', () => {
    const chunk = compile('true && false');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.AND);
  });

  it('should compile variable definition', () => {
    const chunk = compile('let x = 42');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.DEFINE_GLOBAL);
    expect(chunk.names).toContain('x');
  });

  it('should compile variable load', () => {
    const chunk = compile('let x = 42\nx');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.LOAD_GLOBAL);
  });

  it('should compile function declaration', () => {
    const chunk = compile('function add(a, b) { return a + b }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.MAKE_FUNCTION);
    expect(codes).toContain(OpCode.DEFINE_GLOBAL);
    expect(chunk.names).toContain('add');
    // Should have a CompiledFunction in constants
    const funcConstants = chunk.constants.filter(
      (c) => typeof c === 'object' && c !== null && 'params' in c && 'body' in c
    );
    expect(funcConstants.length).toBeGreaterThanOrEqual(1);
  });

  it('should compile function call', () => {
    const chunk = compile('add(3, 4)');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.CALL);
  });

  it('should compile if-else statement', () => {
    const chunk = compile('if 5 > 3 { let x = 100 }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.JUMP_IF_FALSE);
    expect(codes).toContain(OpCode.JUMP);
  });

  it('should compile while loop', () => {
    const chunk = compile('let i = 0\nwhile i < 5 { i = i + 1 }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.JUMP_IF_FALSE);
    expect(codes).toContain(OpCode.JUMP);
    expect(codes).toContain(OpCode.LT);
  });

  it('should compile list literal', () => {
    const chunk = compile('[1, 2, 3]');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.MAKE_LIST);
  });

  it('should compile object literal', () => {
    const chunk = compile('{ a: 1, b: "x" }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.MAKE_OBJECT);
  });

  it('should compile member access', () => {
    const chunk = compile('obj.prop');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.MEMBER_GET);
  });

  it('should compile index access', () => {
    const chunk = compile('arr[0]');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.INDEX_GET);
  });

  it('should compile prefix negation', () => {
    const chunk = compile('-5');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.NEG);
  });

  it('should compile prefix not', () => {
    const chunk = compile('!true');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.NOT);
  });

  it('should always end with HALT', () => {
    const chunk = compile('1 + 2');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes[codes.length - 1]).toBe(OpCode.HALT);
  });

  it('should compile for-in range loop', () => {
    const chunk = compile('let s = 0\nfor i in 1..5 { s = s + i }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.LTE);
    expect(codes).toContain(OpCode.JUMP_IF_FALSE);
  });

  it('should compile for-in list loop', () => {
    const chunk = compile('let s = 0\nfor i in [1, 2, 3] { s = s + i }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.MAKE_LIST);
    expect(codes).toContain(OpCode.LT);
  });

  it('should deduplicate constants', () => {
    const chunk = compile('1 + 1 + 1');
    // Constants pool should only have one entry for 1
    const ones = chunk.constants.filter((c) => c === 1);
    expect(ones.length).toBe(1);
  });

  it('should deduplicate names', () => {
    const chunk = compile('let x = 1\nx = x + 1');
    const xEntries = chunk.names.filter((n) => n === 'x');
    expect(xEntries.length).toBe(1);
  });

  it('should compile class declaration', () => {
    const chunk = compile('class Point { let x let y function init(a, b) { x = a } }');
    const codes = chunk.instructions.map((i) => i.opcode);
    expect(codes).toContain(OpCode.PUSH_CONST);
    expect(codes).toContain(OpCode.DEFINE_GLOBAL);
    expect(chunk.names).toContain('Point');
  });
});
