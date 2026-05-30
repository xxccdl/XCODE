import { RuntimeValue } from './values';

export class Environment {
  private variables: Map<string, RuntimeValue> = new Map();
  private parent: Environment | null;

  constructor(parent?: Environment) {
    this.parent = parent || null;
  }

  define(name: string, value: RuntimeValue): void {
    this.variables.set(name, value);
  }

  lookup(name: string): RuntimeValue {
    if (this.variables.has(name)) return this.variables.get(name)!;
    if (this.parent) return this.parent.lookup(name);
    throw new Error(`Undefined variable: '${name}'`);
  }

  assign(name: string, value: RuntimeValue): void {
    if (this.variables.has(name)) { this.variables.set(name, value); return; }
    if (this.parent) { this.parent.assign(name, value); return; }
    throw new Error(`Cannot assign to undefined variable: '${name}'`);
  }

  has(name: string): boolean {
    if (this.variables.has(name)) return true;
    if (this.parent) return this.parent.has(name);
    return false;
  }

  /** Returns entries of locally defined variables (does not walk up to parent). */
  getLocalEntries(): IterableIterator<[string, RuntimeValue]> {
    return this.variables.entries();
  }
}