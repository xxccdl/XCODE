import { OpCode, BytecodeChunk, CompiledFunction, isCompiledFunction } from './opcodes';
import {
  RuntimeValue, XNumber, XString, XBoolean, XNull, XList, XObject,
  XFunction, XBuiltinFunction, XClass, XInstance,
  isTruthy, valuesEqual,
} from '../../runtime/values';
import { Environment } from '../../runtime/environment';
import { registerBuiltins } from '../../runtime/builtins/index';

/**
 * VM-compatible compiled method info stored in class definitions.
 */
interface VmMethod {
  name: string;
  params: string[];
  body: BytecodeChunk;
}

/**
 * VM-compatible class info stored in constants pool.
 * Created by the compiler for class declarations.
 */
interface VmClassInfo {
  kind: 'VmClassInfo';
  className: string;
  propNames: string[];
  methods: VmMethod[];
}

/**
 * Runtime class representation in the VM.
 * Wraps VmClassInfo with instantiation logic.
 */
class VmClass {
  constructor(public info: VmClassInfo) {}
}

/**
 * Type guard for VmClassInfo.
 */
function isVmClassInfo(v: unknown): v is VmClassInfo {
  return typeof v === 'object' && v !== null && (v as any).kind === 'VmClassInfo';
}

/**
 * Call frame for function execution.
 */
interface CallFrame {
  chunk: BytecodeChunk;
  ip: number;
  locals: Map<string, RuntimeValue>;
  stackBase: number;
}

/**
 * Virtual Machine for XCODE Bytecode.
 *
 * Stack-based VM executing compiled bytecode. Handles all standard
 * XCODE features: variables, control flow, functions, builtins,
 * data structures, and OOP (classes/instances).
 */
export class VM {
  private stack: unknown[] = [];
  private globals: Map<string, RuntimeValue> = new Map();
  private frames: CallFrame[] = [];
  private currentFrame!: CallFrame;

  constructor() {
    this.registerBuiltins();
  }

  /**
   * Execute a bytecode chunk and return the final result.
   */
  execute(chunk: BytecodeChunk): RuntimeValue {
    this.frames = [{
      chunk,
      ip: 0,
      locals: new Map(),
      stackBase: 0,
    }];
    this.currentFrame = this.frames[0];

    while (true) {
      const frame = this.currentFrame;

      if (frame.ip >= frame.chunk.instructions.length) {
        if (this.frames.length === 1) {
          return this.asRuntimeValue(this.stack.pop());
        }
        // End of non-top frame: implicit return null
        this.frames.pop();
        this.currentFrame = this.frames[this.frames.length - 1];
        this.stack.length = this.currentFrame.stackBase;
        this.stack.push(new XNull());
        continue;
      }

      const inst = frame.chunk.instructions[frame.ip];
      frame.ip++;

      try {
        switch (inst.opcode) {
          // ── Stack ───────────────────────────────────────
          case OpCode.PUSH_CONST:
            this.stack.push(this.wrapConstant(frame.chunk.constants[inst.operand!]));
            break;
          case OpCode.PUSH_NULL:
            this.stack.push(new XNull());
            break;
          case OpCode.PUSH_TRUE:
            this.stack.push(new XBoolean(true));
            break;
          case OpCode.PUSH_FALSE:
            this.stack.push(new XBoolean(false));
            break;
          case OpCode.POP:
            this.stack.pop();
            break;
          case OpCode.DUP:
            this.stack.push(this.stack[this.stack.length - 1]);
            break;

          // ── Variables ───────────────────────────────────
          case OpCode.LOAD_GLOBAL: {
            const name = frame.chunk.names[inst.operand!];
            const val = this.globals.get(name);
            if (val === undefined) throw new Error(`Undefined variable: '${name}'`);
            this.stack.push(val);
            break;
          }
          case OpCode.STORE_GLOBAL: {
            const name = frame.chunk.names[inst.operand!];
            this.globals.set(name, this.stack[this.stack.length - 1] as RuntimeValue);
            break;
          }
          case OpCode.DEFINE_GLOBAL: {
            const name = frame.chunk.names[inst.operand!];
            // Store raw value; it may be RuntimeValue, CompiledFunction, or VmClassInfo
            this.globals.set(name, this.stack.pop() as RuntimeValue);
            break;
          }
          case OpCode.LOAD: {
            const name = frame.chunk.names[inst.operand!];
            const val = frame.locals.get(name);
            if (val === undefined) throw new Error(`Undefined local: '${name}'`);
            this.stack.push(val);
            break;
          }
          case OpCode.STORE: {
            const name = frame.chunk.names[inst.operand!];
            frame.locals.set(name, this.asRuntimeValue(this.stack[this.stack.length - 1]));
            break;
          }

          // ── Arithmetic ──────────────────────────────────
          case OpCode.ADD: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(this.evalAdd(a, b));
            break;
          }
          case OpCode.SUB: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XNumber(a - b));
            break;
          }
          case OpCode.MUL: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XNumber(a * b));
            break;
          }
          case OpCode.DIV: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XNumber(a / b));
            break;
          }
          case OpCode.MOD: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XNumber(a % b));
            break;
          }
          case OpCode.NEG: {
            this.stack.push(new XNumber(-this.popNum()));
            break;
          }

          // ── Comparison ──────────────────────────────────
          case OpCode.EQ: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(valuesEqual(a, b)));
            break;
          }
          case OpCode.NEQ: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(!valuesEqual(a, b)));
            break;
          }
          case OpCode.GT: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XBoolean(a > b));
            break;
          }
          case OpCode.LT: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XBoolean(a < b));
            break;
          }
          case OpCode.GTE: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XBoolean(a >= b));
            break;
          }
          case OpCode.LTE: {
            const b = this.popNum(); const a = this.popNum();
            this.stack.push(new XBoolean(a <= b));
            break;
          }

          // ── Logic ───────────────────────────────────────
          case OpCode.AND: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(isTruthy(a) && isTruthy(b)));
            break;
          }
          case OpCode.OR: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(isTruthy(a) || isTruthy(b)));
            break;
          }
          case OpCode.NOT: {
            this.stack.push(new XBoolean(!isTruthy(this.asRuntimeValue(this.stack.pop()))));
            break;
          }

          // ── Control flow ────────────────────────────────
          case OpCode.JUMP:
            frame.ip = inst.operand!;
            break;
          case OpCode.JUMP_IF_FALSE:
            if (!isTruthy(this.asRuntimeValue(this.stack.pop()))) {
              frame.ip = inst.operand!;
            }
            break;
          case OpCode.JUMP_IF_TRUE:
            if (isTruthy(this.asRuntimeValue(this.stack.pop()))) {
              frame.ip = inst.operand!;
            }
            break;

          // ── Functions ───────────────────────────────────
          case OpCode.MAKE_FUNCTION:
            // Push CompiledFunction from constants pool
            this.stack.push(frame.chunk.constants[inst.operand!]);
            break;

          case OpCode.CALL: {
            const argCount = inst.operand!;
            this.executeCall(argCount);
            break;
          }

          case OpCode.RETURN: {
            const retVal = this.asRuntimeValue(this.stack.pop());
            const returningFrame = this.frames.pop()!;
            if (this.frames.length === 0) return retVal;
            this.currentFrame = this.frames[this.frames.length - 1];
            // Truncate stack to where the returning frame started,
            // then push the return value
            this.stack.length = returningFrame.stackBase;
            this.stack.push(retVal);
            break;
          }

          // ── Data structures ─────────────────────────────
          case OpCode.MAKE_LIST: {
            const count = inst.operand!;
            const elements: RuntimeValue[] = [];
            for (let i = count - 1; i >= 0; i--) {
              elements[i] = this.asRuntimeValue(this.stack.pop());
            }
            this.stack.push(new XList(elements));
            break;
          }
          case OpCode.MAKE_OBJECT: {
            const count = inst.operand!;
            const props = new Map<string, RuntimeValue>();
            for (let i = 0; i < count; i++) {
              const val = this.asRuntimeValue(this.stack.pop());
              const key = this.asRuntimeValue(this.stack.pop()) as XString;
              props.set(key.value, val);
            }
            this.stack.push(new XObject(props));
            break;
          }
          case OpCode.INDEX_GET: {
            const idx = this.asRuntimeValue(this.stack.pop());
            const obj = this.asRuntimeValue(this.stack.pop());
            this.stack.push(this.evalIndexGet(obj, idx));
            break;
          }
          case OpCode.INDEX_SET: {
            const val = this.asRuntimeValue(this.stack.pop());
            const idx = this.asRuntimeValue(this.stack.pop());
            const obj = this.asRuntimeValue(this.stack.pop());
            if (obj instanceof XList && idx instanceof XNumber) {
              obj.elements[idx.value] = val;
            }
            this.stack.push(val);
            break;
          }
          case OpCode.MEMBER_GET: {
            const prop = this.asRuntimeValue(this.stack.pop());
            const obj = this.asRuntimeValue(this.stack.pop());
            this.stack.push(this.evalMemberGet(obj, prop));
            break;
          }

          // ── Misc ────────────────────────────────────────
          case OpCode.HALT: {
            const result = this.stack.pop();
            return this.asRuntimeValue(result);
          }

          default:
            throw new Error(`Unknown opcode: ${inst.opcode}`);
        }
      } catch (err) {
        throw new Error(
          `VM error at ip=${frame.ip - 1} op=${inst.opcode}: ` +
          `${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  // ─── Call execution ────────────────────────────────────────────

  private executeCall(argCount: number): void {
    // Pop args from stack (args were pushed left-to-right, so top is last arg)
    const args: RuntimeValue[] = [];
    for (let i = 0; i < argCount; i++) {
      args.unshift(this.asRuntimeValue(this.stack.pop()));
    }

    const calleeRaw = this.stack.pop();
    const callee = this.asRuntimeValue(calleeRaw);

    // 1. Bytecode-compiled function
    if (isCompiledFunction(calleeRaw)) {
      const func = calleeRaw as CompiledFunction;
      this.pushCallFrame(func.body, func.params, args);
      return;
    }

    // 2. Builtin function (from globals)
    if (callee instanceof XBuiltinFunction) {
      const env = this.buildEnv();
      this.stack.push(callee.fn(args, env));
      return;
    }

    // 3. VmClass (bytecode class) -> instantiation
    if (calleeRaw instanceof VmClass) {
      this.instantiateClass(calleeRaw, args);
      return;
    }

    // 4. XClass (interpreter class) -> basic instantiation (no init call)
    if (callee instanceof XClass) {
      const fields = new Map<string, RuntimeValue>();
      for (const [propName] of callee.properties) {
        fields.set(propName, new XNull());
      }
      this.stack.push(new XInstance(callee, fields));
      return;
    }

    // 5. VmClassInfo constant (class definition from constant pool)
    if (isVmClassInfo(calleeRaw)) {
      const vmClass = new VmClass(calleeRaw);
      this.instantiateClass(vmClass, args);
      return;
    }

    throw new Error(`Not callable: ${typeof calleeRaw}`);
  }

  /**
   * Create and push a new call frame for a bytecode function.
   */
  private pushCallFrame(body: BytecodeChunk, params: string[], args: RuntimeValue[]): void {
    const frame: CallFrame = {
      chunk: body,
      ip: 0,
      locals: new Map(),
      stackBase: this.stack.length,
    };
    for (let i = 0; i < params.length; i++) {
      frame.locals.set(params[i], args[i] || new XNull());
    }
    this.frames.push(frame);
    this.currentFrame = frame;
  }

  /**
   * Instantiate a VmClass: create fields and call init method.
   */
  private instantiateClass(vmClass: VmClass, args: RuntimeValue[]): void {
    const info = vmClass.info;

    // Build an XClass for compatibility with XInstance
    const propMap = new Map<string, import('../../compiler/parser/ast').XType | null>();
    for (const pn of info.propNames) {
      propMap.set(pn, null);
    }
    const methodMap = new Map<string, XFunction>();
    for (const m of info.methods) {
      // Store VmMethod alongside XFunction for VM access
      const xfn = new XFunction(m.name, m.params, [], new Environment());
      (xfn as any)._vmMethod = m;
      methodMap.set(m.name, xfn);
    }
    const klass = new XClass(info.className, propMap, methodMap);

    // Create fields
    const fields = new Map<string, RuntimeValue>();
    for (const pn of info.propNames) {
      fields.set(pn, new XNull());
    }
    const instance = new XInstance(klass, fields);

    // Call init if defined
    const initMethod = info.methods.find((m) => m.name === 'init');
    if (initMethod) {
      // Set up special frame for init
      this.stack.push(instance); // save instance temporarily
      const initArgs = [instance, ...args];
      // Push 'this' into locals
      const frame: CallFrame = {
        chunk: initMethod.body,
        ip: 0,
        locals: new Map(),
        stackBase: this.stack.length,
      };
      for (let i = 0; i < initMethod.params.length; i++) {
        frame.locals.set(initMethod.params[i], initArgs[i] || new XNull());
      }
      // But instance is already pushed; push init body frame
      this.frames.push(frame);
      this.currentFrame = frame;
    } else {
      this.stack.push(instance);
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────

  private popNum(): number {
    const v = this.asRuntimeValue(this.stack.pop());
    if (v instanceof XNumber) return v.value;
    if (v instanceof XBoolean) return v.value ? 1 : 0;
    if (v instanceof XNull) return 0;
    return Number((v as any).value) || 0;
  }

  private asRuntimeValue(v: unknown): RuntimeValue {
    if (v === null || v === undefined) return new XNull();
    if (v instanceof XNumber || v instanceof XString || v instanceof XBoolean ||
        v instanceof XNull || v instanceof XList || v instanceof XObject ||
        v instanceof XFunction || v instanceof XBuiltinFunction ||
        v instanceof XClass || v instanceof XInstance || v instanceof VmClass) {
      return v instanceof VmClass ? new XNull() : v;
    }
    if (typeof v === 'number') return new XNumber(v);
    if (typeof v === 'string') return new XString(v);
    if (typeof v === 'boolean') return new XBoolean(v);
    return new XNull();
  }

  /**
   * Wrap a constant pool value into a RuntimeValue.
   * CompiledFunction and VmClassInfo objects pass through without wrapping.
   */
  private wrapConstant(c: unknown): unknown {
    if (c === null) return new XNull();
    if (typeof c === 'number') return new XNumber(c);
    if (typeof c === 'string') return new XString(c);
    if (typeof c === 'boolean') return new XBoolean(c);
    // CompiledFunction, VmClassInfo, etc. pass through as-is
    return c;
  }

  private evalAdd(a: RuntimeValue, b: RuntimeValue): RuntimeValue {
    if (a instanceof XString || b instanceof XString) {
      const aStr = a instanceof XString ? a.value : String((a as any).value ?? '');
      const bStr = b instanceof XString ? b.value : String((b as any).value ?? '');
      return new XString(aStr + bStr);
    }
    const aNum = a instanceof XNumber ? a.value : 0;
    const bNum = b instanceof XNumber ? b.value : 0;
    return new XNumber(aNum + bNum);
  }

  private evalIndexGet(obj: RuntimeValue, idx: RuntimeValue): RuntimeValue {
    if (obj instanceof XList && idx instanceof XNumber) {
      return obj.elements[idx.value] || new XNull();
    }
    if (obj instanceof XString && idx instanceof XNumber) {
      return new XString(obj.value[idx.value] || '');
    }
    return new XNull();
  }

  private evalMemberGet(obj: RuntimeValue, prop: RuntimeValue): RuntimeValue {
    const propName = prop instanceof XString ? prop.value : String((prop as any).value ?? '');

    if (obj instanceof XInstance) {
      if (obj.fields.has(propName)) return obj.fields.get(propName)!;
      if (obj.klass.methods.has(propName)) return obj.klass.methods.get(propName)!;
      return new XNull();
    }
    if (obj instanceof XObject) {
      return obj.properties.get(propName) || new XNull();
    }
    // Support .length on lists
    if (obj instanceof XList && propName === 'length') {
      return new XNumber(obj.elements.length);
    }
    return new XNull();
  }

  /**
   * Build an Environment from the VM's globals for builtin calls.
   */
  private buildEnv(): Environment {
    const env = new Environment();
    for (const [key, val] of this.globals) {
      env.define(key, val);
    }
    return env;
  }

  private registerBuiltins(): void {
    const env = new Environment();
    registerBuiltins(env);
    for (const [name, value] of env.getLocalEntries()) {
      this.globals.set(name, value);
    }
  }
}
