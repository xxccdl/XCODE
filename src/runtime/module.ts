import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { Interpreter } from '../compiler/codegen/interpreter';
import { Environment } from './environment';

export class ModuleSystem {
  private loadedModules: Map<string, Environment> = new Map();
  private loadingStack: Set<string> = new Set();
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  /**
   * Load a module and return its exported environment.
   * Handles caching and circular import detection.
   */
  loadModule(sourcePath: string, currentFile: string): Environment {
    const fullPath = this.resolvePath(sourcePath, currentFile);

    // Check for circular imports
    if (this.loadingStack.has(fullPath)) {
      throw new Error(`Circular import detected: '${sourcePath}' (resolved to '${fullPath}')`);
    }

    // Return cached module
    if (this.loadedModules.has(fullPath)) {
      return this.loadedModules.get(fullPath)!;
    }

    if (!existsSync(fullPath)) {
      throw new Error(`Module not found: '${sourcePath}' (resolved to '${fullPath}')`);
    }

    this.loadingStack.add(fullPath);

    const source = readFileSync(fullPath, 'utf-8');
    const interpreter = new Interpreter(source, {
      moduleMode: true,
      currentFile: fullPath,
      moduleSystem: this,
    });
    interpreter.interpret();

    this.loadingStack.delete(fullPath);

    const exports = interpreter.getExports();
    this.loadedModules.set(fullPath, exports);
    return exports;
  }

  /**
   * Resolve an import path relative to the current file's directory.
   */
  resolvePath(importPath: string, currentFile: string): string {
    const currentDir = currentFile ? dirname(currentFile) : this.basePath;
    return resolve(currentDir, importPath);
  }
}