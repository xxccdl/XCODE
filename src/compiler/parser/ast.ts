export interface Program {
  kind: 'Program';
  body: Statement[];
}

// ─── Type System ───────────────────────────────────────────────

export type XType = NumberType | StringType | BooleanType | ListType | ObjectType | FunctionType | NullType | AnyType | CustomType;

export interface NumberType { kind: 'NumberType'; }
export interface StringType { kind: 'StringType'; }
export interface BooleanType { kind: 'BooleanType'; }
export interface ListType { kind: 'ListType'; elementType: XType; }
export interface ObjectType { kind: 'ObjectType'; }
export interface FunctionType { kind: 'FunctionType'; paramTypes: XType[]; returnType: XType; }
export interface NullType { kind: 'NullType'; }
export interface AnyType { kind: 'AnyType'; }
export interface CustomType { kind: 'CustomType'; name: string; }

// ─── Statements ────────────────────────────────────────────────

export type Statement =
  | LetStatement | ExpressionStatement | ReturnStatement
  | IfStatement | WhileStatement | ForStatement
  | FunctionDeclaration | BlockStatement | ClassDeclaration
  | ImportStatement | ExportStatement;

export type Expression =
  | Identifier | NumberLiteral | StringLiteral | BooleanLiteral | NullLiteral
  | ListLiteral | ObjectLiteral | InfixExpression | PrefixExpression
  | CallExpression | MemberExpression | IndexExpression
  | AssignmentExpression | RangeExpression | FunctionExpression
  | NewExpression | ThisExpression;

export interface LetStatement {
  kind: 'LetStatement';
  name: Identifier;
  value: Expression;
  typeAnnotation?: XType;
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
  returnType?: XType;
}

export interface FunctionExpression {
  kind: 'FunctionExpression';
  params: Identifier[];
  body: Statement[];
  returnType?: XType;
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

export interface Identifier { kind: 'Identifier'; value: string; typeAnnotation?: XType; }
export interface NumberLiteral { kind: 'NumberLiteral'; value: number; }
export interface StringLiteral { kind: 'StringLiteral'; value: string; }
export interface BooleanLiteral { kind: 'BooleanLiteral'; value: boolean; }
export interface NullLiteral { kind: 'NullLiteral'; value: null; }
export interface ListLiteral { kind: 'ListLiteral'; elements: Expression[]; }
export interface ObjectLiteral { kind: 'ObjectLiteral'; properties: Map<string, Expression>; }
export interface RangeExpression { kind: 'RangeExpression'; start: Expression; end: Expression; }

// ─── Class & OOP ───────────────────────────────────────────────

export interface ClassDeclaration {
  kind: 'ClassDeclaration';
  name: Identifier;
  properties: LetStatement[];
  methods: FunctionDeclaration[];
}

export interface NewExpression {
  kind: 'NewExpression';
  className: Identifier;
  args: Expression[];
}

export interface ThisExpression {
  kind: 'ThisExpression';
}

// ─── Module System ───────────────────────────────────────────

export interface ImportStatement {
  kind: 'ImportStatement';
  symbols: Identifier[] | null;  // null = import all
  source: string;                // file path
}

export interface ExportStatement {
  kind: 'ExportStatement';
  declaration: LetStatement | FunctionDeclaration | ClassDeclaration;
}