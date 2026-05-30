import { BytecodeChunk } from './opcodes';

/**
 * Maps a bytecode instruction offset to its original source location.
 */
export interface SourceMapping {
  /** Index of the instruction in the chunk */
  bytecodeOffset: number;
  /** 0-based line number in the source file */
  sourceLine: number;
  /** 0-based column number in the source file */
  sourceColumn: number;
}

/**
 * Generate source map from a compiled bytecode chunk.
 *
 * Maps each instruction back to its originating source line.
 * Column information is set to 0 by default (the AST does not
 * currently carry precise column data).
 */
export function generateSourceMap(chunk: BytecodeChunk, _source?: string): SourceMapping[] {
  return chunk.instructions.map((inst, i) => ({
    bytecodeOffset: i,
    sourceLine: inst.line,
    sourceColumn: 0,
  }));
}

/**
 * Format a source map entry as a human-readable string.
 */
export function formatSourceMapping(mapping: SourceMapping): string {
  return `[${mapping.bytecodeOffset}] -> line ${mapping.sourceLine}:${mapping.sourceColumn}`;
}
