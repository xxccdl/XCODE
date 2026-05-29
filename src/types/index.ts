export interface SourcePosition {
  line: number;
  column: number;
  index: number;
}

export interface CompilerError {
  message: string;
  position: SourcePosition;
  suggestion?: string;
  errorCode: string;
}