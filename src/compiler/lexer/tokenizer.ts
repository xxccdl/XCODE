import { Token, TokenType, KEYWORDS } from './tokens';

export class Tokenizer {
  private source: string;
  private tokens: Token[] = [];
  private start = 0;
  private current = 0;
  private line = 1;
  private column = 1;

  constructor(source: string) {
    this.source = source;
  }

  tokenize(): Token[] {
    while (!this.isAtEnd()) {
      this.start = this.current;
      this.scanToken();
    }
    this.tokens.push(this.makeToken(TokenType.EOF, '', null));
    return this.tokens;
  }

  private scanToken(): void {
    const c = this.advance();
    switch (c) {
      case '(': this.addToken(TokenType.LPAREN); break;
      case ')': this.addToken(TokenType.RPAREN); break;
      case '{': this.addToken(TokenType.LBRACE); break;
      case '}': this.addToken(TokenType.RBRACE); break;
      case '[': this.addToken(TokenType.LBRACKET); break;
      case ']': this.addToken(TokenType.RBRACKET); break;
      case ',': this.addToken(TokenType.COMMA); break;
      case '.': this.handleDot(); break;
      case ':': this.addToken(TokenType.COLON); break;
      case ';': this.addToken(TokenType.SEMICOLON); break;
      case '+': this.addToken(TokenType.PLUS); break;
      case '-': this.addToken(TokenType.MINUS); break;
      case '*': this.addToken(TokenType.STAR); break;
      case '%': this.addToken(TokenType.PERCENT); break;
      case '/': this.handleSlash(); break;
      case '!': this.addToken(this.match('=') ? TokenType.NOT_EQ : TokenType.NOT); break;
      case '=': this.addToken(this.match('=') ? TokenType.EQ_EQ : TokenType.EQUALS); break;
      case '>': this.addToken(this.match('=') ? TokenType.GREATER_EQ : TokenType.GREATER); break;
      case '<': this.addToken(this.match('=') ? TokenType.LESS_EQ : TokenType.LESS); break;
      case '&': if (this.match('&')) this.addToken(TokenType.AND); break;
      case '|': if (this.match('|')) this.addToken(TokenType.OR); break;
      case '"': this.handleString(); break;
      case ' ':
      case '\r':
      case '\t':
        break;
      case '\n':
        this.line++;
        this.column = 1;
        break;
      default:
        if (this.isDigit(c)) {
          this.handleNumber();
        } else if (this.isAlpha(c)) {
          this.handleIdentifier();
        }
        break;
    }
  }

  private handleDot(): void {
    if (this.match('.')) {
      this.addToken(TokenType.RANGE);
    } else {
      this.addToken(TokenType.DOT);
    }
  }

  private handleSlash(): void {
    if (this.match('/')) {
      while (this.peek() !== '\n' && !this.isAtEnd()) {
        this.advance();
      }
    } else if (this.match('*')) {
      while (!this.isAtEnd()) {
        if (this.peek() === '*' && this.peekNext() === '/') {
          this.advance();
          this.advance();
          return;
        }
        if (this.peek() === '\n') {
          this.line++;
          this.column = 1;
        }
        this.advance();
      }
    } else {
      this.addToken(TokenType.SLASH);
    }
  }

  private handleString(): void {
    let value = '';
    while (this.peek() !== '"' && !this.isAtEnd()) {
      if (this.peek() === '\n') {
        this.line++;
        this.column = 1;
      }
      if (this.peek() === '\\' && this.peekNext() === '"') {
        this.advance();
        value += '"';
        this.advance();
        continue;
      }
      value += this.advance();
    }
    if (this.isAtEnd()) return;
    this.advance();
    this.addTokenWithValue(TokenType.STRING, value);
  }

  private handleNumber(): void {
    while (this.isDigit(this.peek())) {
      this.advance();
    }
    if (this.peek() === '.' && this.isDigit(this.peekNext())) {
      this.advance();
      while (this.isDigit(this.peek())) {
        this.advance();
      }
    }
    const lexeme = this.source.slice(this.start, this.current);
    this.addTokenWithValue(TokenType.NUMBER, Number(lexeme));
  }

  private handleIdentifier(): void {
    while (this.isAlphaNumeric(this.peek())) {
      this.advance();
    }
    const lexeme = this.source.slice(this.start, this.current);
    const keywordType = KEYWORDS[lexeme];
    if (keywordType) {
      if (keywordType === TokenType.TRUE) this.addTokenWithValue(TokenType.TRUE, true);
      else if (keywordType === TokenType.FALSE) this.addTokenWithValue(TokenType.FALSE, false);
      else if (keywordType === TokenType.NULL) this.addTokenWithValue(TokenType.NULL, null);
      else this.addToken(keywordType);
    } else {
      this.addTokenWithValue(TokenType.IDENTIFIER, lexeme);
    }
  }

  private advance(): string {
    const c = this.source[this.current];
    this.current++;
    this.column++;
    return c;
  }

  private peek(): string {
    if (this.isAtEnd()) return '\0';
    return this.source[this.current];
  }

  private peekNext(): string {
    if (this.current + 1 >= this.source.length) return '\0';
    return this.source[this.current + 1];
  }

  private match(expected: string): boolean {
    if (this.isAtEnd()) return false;
    if (this.source[this.current] !== expected) return false;
    this.current++;
    this.column++;
    return true;
  }

  private isAtEnd(): boolean {
    return this.current >= this.source.length;
  }

  private isDigit(c: string): boolean {
    return c >= '0' && c <= '9';
  }

  private isAlpha(c: string): boolean {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
  }

  private isAlphaNumeric(c: string): boolean {
    return this.isAlpha(c) || this.isDigit(c);
  }

  private addToken(type: TokenType): void {
    const lexeme = this.source.slice(this.start, this.current);
    this.tokens.push({ type, lexeme, value: lexeme, line: this.line, column: this.column - lexeme.length });
  }

  private addTokenWithValue(type: TokenType, value: string | number | boolean | null): void {
    const lexeme = this.source.slice(this.start, this.current);
    this.tokens.push({ type, lexeme, value, line: this.line, column: this.column - lexeme.length });
  }

  private makeToken(type: TokenType, lexeme: string, value: string | number | boolean | null): Token {
    return { type, lexeme, value, line: this.line, column: this.column };
  }
}