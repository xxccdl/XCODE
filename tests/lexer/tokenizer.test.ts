import { describe, it, expect } from 'vitest';
import { Tokenizer } from '../../src/compiler/lexer/tokenizer';
import { TokenType } from '../../src/compiler/lexer/tokens';

describe('Tokenizer', () => {
  it('should tokenize let statement', () => {
    const tokens = new Tokenizer('let x = 42').tokenize();
    expect(tokens.map(t => t.type)).toEqual([
      TokenType.LET, TokenType.IDENTIFIER, TokenType.EQUALS, TokenType.NUMBER, TokenType.EOF,
    ]);
  });

  it('should tokenize all keywords', () => {
    const tokens = new Tokenizer('function if else while for in return true false null').tokenize();
    expect(tokens.map(t => t.type)).toEqual([
      TokenType.FUNCTION, TokenType.IF, TokenType.ELSE, TokenType.WHILE, TokenType.FOR,
      TokenType.IN, TokenType.RETURN, TokenType.TRUE, TokenType.FALSE, TokenType.NULL, TokenType.EOF,
    ]);
  });

  it('should tokenize operators and delimiters', () => {
    const tokens = new Tokenizer('+ - * / % == != > < >= <= && || !').tokenize();
    expect(tokens.map(t => t.type)).toEqual([
      TokenType.PLUS, TokenType.MINUS, TokenType.STAR, TokenType.SLASH, TokenType.PERCENT,
      TokenType.EQ_EQ, TokenType.NOT_EQ, TokenType.GREATER, TokenType.LESS,
      TokenType.GREATER_EQ, TokenType.LESS_EQ, TokenType.AND, TokenType.OR, TokenType.NOT, TokenType.EOF,
    ]);
  });

  it('should tokenize strings', () => {
    const tokens = new Tokenizer('"hello" "world"').tokenize();
    expect(tokens[0].value).toBe('hello');
    expect(tokens[1].value).toBe('world');
  });

  it('should skip comments', () => {
    const tokens = new Tokenizer('// comment\nlet x = 1\n/* block */\nlet y = 2').tokenize();
    expect(tokens.map(t => t.type)).toEqual([
      TokenType.LET, TokenType.IDENTIFIER, TokenType.EQUALS, TokenType.NUMBER,
      TokenType.LET, TokenType.IDENTIFIER, TokenType.EQUALS, TokenType.NUMBER, TokenType.EOF,
    ]);
  });

  it('should track line and column', () => {
    const tokens = new Tokenizer('let x = 1\nlet y = 2').tokenize();
    expect(tokens[0].line).toBe(1);
    expect(tokens[4].line).toBe(2);
  });
});