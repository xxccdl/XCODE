export enum TokenType {
  LET = 'LET',
  FUNCTION = 'FUNCTION',
  IF = 'IF',
  ELSE = 'ELSE',
  WHILE = 'WHILE',
  FOR = 'FOR',
  IN = 'IN',
  RETURN = 'RETURN',
  TRUE = 'TRUE',
  FALSE = 'FALSE',
  NULL = 'NULL',

  IDENTIFIER = 'IDENTIFIER',
  NUMBER = 'NUMBER',
  STRING = 'STRING',

  PLUS = 'PLUS',
  MINUS = 'MINUS',
  STAR = 'STAR',
  SLASH = 'SLASH',
  PERCENT = 'PERCENT',
  EQ_EQ = 'EQ_EQ',
  NOT_EQ = 'NOT_EQ',
  GREATER = 'GREATER',
  LESS = 'LESS',
  GREATER_EQ = 'GREATER_EQ',
  LESS_EQ = 'LESS_EQ',
  AND = 'AND',
  OR = 'OR',
  NOT = 'NOT',
  EQUALS = 'EQUALS',

  LPAREN = 'LPAREN',
  RPAREN = 'RPAREN',
  LBRACE = 'LBRACE',
  RBRACE = 'RBRACE',
  LBRACKET = 'LBRACKET',
  RBRACKET = 'RBRACKET',
  COMMA = 'COMMA',
  DOT = 'DOT',
  COLON = 'COLON',
  SEMICOLON = 'SEMICOLON',
  RANGE = 'RANGE',
  ARROW = 'ARROW',

  EOF = 'EOF',
}

export interface Token {
  type: TokenType;
  lexeme: string;
  value: string | number | boolean | null;
  line: number;
  column: number;
}

export const KEYWORDS: Record<string, TokenType> = {
  'let': TokenType.LET,
  'function': TokenType.FUNCTION,
  'if': TokenType.IF,
  'else': TokenType.ELSE,
  'while': TokenType.WHILE,
  'for': TokenType.FOR,
  'in': TokenType.IN,
  'return': TokenType.RETURN,
  'true': TokenType.TRUE,
  'false': TokenType.FALSE,
  'null': TokenType.NULL,
};