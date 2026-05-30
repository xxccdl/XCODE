/**
 * XCODE Bytecode Instruction Set
 *
 * A stack-based bytecode architecture for efficient execution of XCODE programs.
 * Each instruction consists of an opcode, an optional operand (index into constant
 * pool or name pool), and a source line number for debugging/source maps.
 */

export enum OpCode {
  // ── Stack operations ─────────────────────────────────────────
  PUSH_CONST = 0,    // Push constant from constant pool (operand = pool index)
  PUSH_NULL = 1,     // Push null onto stack
  PUSH_TRUE = 2,     // Push true onto stack
  PUSH_FALSE = 3,    // Push false onto stack
  POP = 4,           // Pop and discard top of stack
  DUP = 5,           // Duplicate top of stack

  // ── Variable operations ──────────────────────────────────────
  LOAD = 10,         // Load local variable by name index
  STORE = 11,        // Store to local variable by name index (value stays on stack)
  LOAD_GLOBAL = 12,  // Load global variable by name index
  STORE_GLOBAL = 13, // Store to global variable by name index (value stays on stack)
  DEFINE_GLOBAL = 14,// Define global variable by name index (pops value)

  // ── Arithmetic ───────────────────────────────────────────────
  ADD = 20,
  SUB = 21,
  MUL = 22,
  DIV = 23,
  MOD = 24,
  NEG = 25,

  // ── Comparison ───────────────────────────────────────────────
  EQ = 30,
  NEQ = 31,
  GT = 32,
  LT = 33,
  GTE = 34,
  LTE = 35,

  // ── Logic ────────────────────────────────────────────────────
  AND = 40,
  OR = 41,
  NOT = 42,

  // ── Control flow ─────────────────────────────────────────────
  JUMP = 50,          // Unconditional jump (operand = target instruction index)
  JUMP_IF_FALSE = 51, // Pop and jump if false (operand = target instruction index)
  JUMP_IF_TRUE = 52,  // Pop and jump if true (operand = target instruction index)

  // ── Functions ────────────────────────────────────────────────
  CALL = 60,          // Call function (operand = arg count)
  CALL_BUILTIN = 61,  // Call builtin by name index (operand = name pool index, args on stack)
  RETURN = 62,        // Return from function (pops value, leaves it for caller)
  MAKE_FUNCTION = 63, // Create function from constant pool entry (operand = pool index)

  // ── Data structures ──────────────────────────────────────────
  MAKE_LIST = 70,     // Pop N elements, push list (operand = element count)
  MAKE_OBJECT = 71,   // Pop N key-value pairs, push object (operand = pair count)
  INDEX_GET = 72,     // Pop index, pop object, push result
  INDEX_SET = 73,     // Pop value, pop index, pop object, push value
  MEMBER_GET = 74,    // Pop property name (string), pop object, push result

  // ── Misc ─────────────────────────────────────────────────────
  HALT = 99,          // Halt execution (pops result)
}

/**
 * A single bytecode instruction.
 */
export interface Instruction {
  opcode: OpCode;
  operand?: number;  // Index into constant pool, name pool, or instruction offset
  line: number;      // Source line for debugging and source maps
}

/**
 * Compiled bytecode for a program or function body.
 */
export interface BytecodeChunk {
  instructions: Instruction[];
  constants: unknown[];  // Constant pool: literal values and function metadata
  names: string[];       // Name pool: variable names, function names, property names
}

/**
 * Runtime representation of a compiled function.
 * Stored in the constant pool and created by MAKE_FUNCTION.
 */
export interface CompiledFunction {
  name: string;
  params: string[];
  body: BytecodeChunk;
}

/**
 * Debug: get human-readable name of an opcode.
 */
export function opcodeName(op: OpCode): string {
  const entry = Object.entries(OpCode).find(([, v]) => v === op);
  return entry ? entry[0] : `UNKNOWN(${op})`;
}

/**
 * Check if a constant pool entry is a CompiledFunction.
 */
export function isCompiledFunction(value: unknown): value is CompiledFunction {
  return (
    typeof value === 'object' &&
    value !== null &&
    'params' in value &&
    'body' in value &&
    'name' in value
  );
}
