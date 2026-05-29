export interface Program {
  kind: 'Program';
  body: Statement[];
}

export type Statement =
  | LetStatement | ExpressionStatement | ReturnStatement
  | IfStatement | WhileStatement | ForStatement
  | FunctionDeclaration | BlockStatement;

export type Expression =
  | Identifier | NumberLiteral | StringLiteral | BooleanLiteral | NullLiteral
  | ListLiteral | ObjectLiteral | InfixExpression | PrefixExpression
  | CallExpression | MemberExpression | IndexExpression
  | AssignmentExpression | RangeExpression | FunctionExpression;

export interface LetStatement {
  kind: 'LetStatement';
  name: Identifier;
  value: Expression;
}

export interface ExpressionStatement {
  kind: 'ExpressionStatement';
  expression: Expression;
}

export interface BlockStatement {
  kind: 'BlockStatement';
  body: Statement[];
}

export interface FunctionDeclaration {
  kind: 'FunctionDeclaration';
  name: Identifier;
  params: Identifier[];
  body: Statement[];
}

export interface FunctionExpression {
  kind: 'FunctionExpression';
  params: Identifier[];
  body: Statement[];
}

export interface ReturnStatement {
  kind: 'ReturnStatement';
  value: Expression | null;
}

export interface IfStatement {
  kind: 'IfStatement';
  condition: Expression;
  consequence: Statement[];
  alternative: Statement[] | null;
}

export interface WhileStatement {
  kind: 'WhileStatement';
  condition: Expression;
  body: Statement[];
}

export interface ForStatement {
  kind: 'ForStatement';
  variable: Identifier;
  iterable: Expression;
  body: Statement[];
}

export interface AssignmentExpression {
  kind: 'AssignmentExpression';
  target: Expression;
  value: Expression;
}

export interface InfixExpression {
  kind: 'InfixExpression';
  left: Expression;
  operator: string;
  right: Expression;
}

export interface PrefixExpression {
  kind: 'PrefixExpression';
  operator: string;
  right: Expression;
}

export interface CallExpression {
  kind: 'CallExpression';
  callee: Expression;
  args: Expression[];
}

export interface MemberExpression {
  kind: 'MemberExpression';
  object: Expression;
  property: Identifier;
}

export interface IndexExpression {
  kind: 'IndexExpression';
  object: Expression;
  index: Expression;
}

export interface Identifier { kind: 'Identifier'; value: string; }
export interface NumberLiteral { kind: 'NumberLiteral'; value: number; }
export interface StringLiteral { kind: 'StringLiteral'; value: string; }
export interface BooleanLiteral { kind: 'BooleanLiteral'; value: boolean; }
export interface NullLiteral { kind: 'NullLiteral'; value: null; }
export interface ListLiteral { kind: 'ListLiteral'; elements: Expression[]; }
export interface ObjectLiteral { kind: 'ObjectLiteral'; properties: Map<string, Expression>; }
export interface RangeExpression { kind: 'RangeExpression'; start: Expression; end: Expression; }