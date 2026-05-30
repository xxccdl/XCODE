import { Statement } from '../compiler/parser/ast';
import type { XType } from '../compiler/parser/ast';
import { Environment } from './environment';

export enum ValueType {
  NUMBER = 'NUMBER', STRING = 'STRING', BOOLEAN = 'BOOLEAN', NULL = 'NULL',
  LIST = 'LIST', OBJECT = 'OBJECT', FUNCTION = 'FUNCTION', BUILTIN_FUNCTION = 'BUILTIN_FUNCTION',
  CLASS = 'CLASS', INSTANCE = 'INSTANCE', MODULE = 'MODULE',
}

export interface RuntimeValue { type: ValueType; }

export class XNumber implements RuntimeValue {
  type = ValueType.NUMBER;
  constructor(public value: number) {}
}

export class XString implements RuntimeValue {
  type = ValueType.STRING;
  constructor(public value: string) {}
}

export class XBoolean implements RuntimeValue {
  type = ValueType.BOOLEAN;
  constructor(public value: boolean) {}
}

export class XNull implements RuntimeValue {
  type = ValueType.NULL;
  value = null;
}

export class XList implements RuntimeValue {
  type = ValueType.LIST;
  constructor(public elements: RuntimeValue[]) {}
}

export class XObject implements RuntimeValue {
  type = ValueType.OBJECT;
  constructor(public properties: Map<string, RuntimeValue>) {}
}

export class XFunction implements RuntimeValue {
  type = ValueType.FUNCTION;
  constructor(
    public name: string,
    public params: string[],
    public body: Statement[],
    public closure: Environment,
  ) {}
}

export class XBuiltinFunction implements RuntimeValue {
  type = ValueType.BUILTIN_FUNCTION;
  constructor(
    public name: string,
    public fn: (args: RuntimeValue[], env: Environment) => RuntimeValue,
  ) {}
}

export class XClass implements RuntimeValue {
  type = ValueType.CLASS;
  constructor(
    public name: string,
    public properties: Map<string, XType | null>,
    public methods: Map<string, XFunction>,
  ) {}
}

export class XInstance implements RuntimeValue {
  type = ValueType.INSTANCE;
  constructor(
    public klass: XClass,
    public fields: Map<string, RuntimeValue>,
  ) {}
}

export function isTruthy(value: RuntimeValue): boolean {
  if (value instanceof XNull) return false;
  if (value instanceof XBoolean) return value.value;
  if (value instanceof XNumber) return value.value !== 0;
  if (value instanceof XString) return value.value !== '';
  if (value instanceof XList) return value.elements.length > 0;
  if (value instanceof XInstance) return true;
  return true;
}

export function valuesEqual(a: RuntimeValue, b: RuntimeValue): boolean {
  if (a instanceof XNull && b instanceof XNull) return true;
  if (a instanceof XNumber && b instanceof XNumber) return a.value === b.value;
  if (a instanceof XString && b instanceof XString) return a.value === b.value;
  if (a instanceof XBoolean && b instanceof XBoolean) return a.value === b.value;
  if (a instanceof XInstance && b instanceof XInstance) return a === b;
  return false;
}