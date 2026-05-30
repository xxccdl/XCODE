import { Tokenizer } from '../lexer/tokenizer';
import { Token, TokenType } from '../lexer/tokens';
import {
  Program, Statement, Expression, LetStatement, ExpressionStatement, BlockStatement,
  FunctionDeclaration, FunctionExpression, ReturnStatement, IfStatement, WhileStatement,
  ForStatement, InfixExpression, PrefixExpression, CallExpression, MemberExpression,
  IndexExpression, AssignmentExpression, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, NullLiteral, ListLiteral, ObjectLiteral, RangeExpression, XType,
  ClassDeclaration, NewExpression, ThisExpression, ImportStatement, ExportStatement,
} from './ast';

type PrefixParseFn = () => Expression;
type InfixParseFn = (left: Expression) => Expression;

enum Precedence {
  LOWEST = 0, ASSIGN = 1, LOGICAL = 2, EQUALS = 3,
  COMPARISON = 4, SUM = 5, PRODUCT = 6, PREFIX = 7, CALL = 8, MEMBER = 9,
}

const PRECEDENCES: Record<string, Precedence> = {
  [TokenType.EQUALS]: Precedence.ASSIGN,
  [TokenType.AND]: Precedence.LOGICAL, [TokenType.OR]: Precedence.LOGICAL,
  [TokenType.EQ_EQ]: Precedence.EQUALS, [TokenType.NOT_EQ]: Precedence.EQUALS,
  [TokenType.GREATER]: Precedence.COMPARISON, [TokenType.LESS]: Precedence.COMPARISON,
  [TokenType.GREATER_EQ]: Precedence.COMPARISON, [TokenType.LESS_EQ]: Precedence.COMPARISON,
  [TokenType.PLUS]: Precedence.SUM, [TokenType.MINUS]: Precedence.SUM,
  [TokenType.STAR]: Precedence.PRODUCT, [TokenType.SLASH]: Precedence.PRODUCT,
  [TokenType.PERCENT]: Precedence.PRODUCT,
  [TokenType.LPAREN]: Precedence.CALL, [TokenType.DOT]: Precedence.MEMBER,
  [TokenType.LBRACKET]: Precedence.MEMBER, [TokenType.RANGE]: Precedence.COMPARISON,
};

export class Parser {
  private tokens: Token[];
  private position = -1;
  private currentToken!: Token;
  private peekToken!: Token;
  private prefixParseFns: Map<TokenType, PrefixParseFn> = new Map();
  private infixParseFns: Map<TokenType, InfixParseFn> = new Map();

  constructor(source: string) {
    const tokenizer = new Tokenizer(source);
    this.tokens = tokenizer.tokenize();
    this.nextToken();
    this.nextToken();
    this.registerPrefixes();
    this.registerInfixes();
  }

  private registerPrefixes(): void {
    this.registerPrefix(TokenType.IDENTIFIER, () => ({ kind: 'Identifier', value: this.currentToken.lexeme }));
    this.registerPrefix(TokenType.NUMBER, () => ({ kind: 'NumberLiteral', value: this.currentToken.value as number }));
    this.registerPrefix(TokenType.STRING, () => ({ kind: 'StringLiteral', value: this.currentToken.value as string }));
    this.registerPrefix(TokenType.TRUE, () => ({ kind: 'BooleanLiteral', value: true }));
    this.registerPrefix(TokenType.FALSE, () => ({ kind: 'BooleanLiteral', value: false }));
    this.registerPrefix(TokenType.NULL, () => ({ kind: 'NullLiteral', value: null }));
    this.registerPrefix(TokenType.LPAREN, this.parseGroupedExpression.bind(this));
    this.registerPrefix(TokenType.LBRACKET, this.parseListLiteral.bind(this));
    this.registerPrefix(TokenType.LBRACE, this.parseObjectLiteral.bind(this));
    this.registerPrefix(TokenType.MINUS, this.parsePrefixExpression.bind(this));
    this.registerPrefix(TokenType.NOT, this.parsePrefixExpression.bind(this));
    this.registerPrefix(TokenType.FUNCTION, this.parseFunctionExpression.bind(this));
    this.registerPrefix(TokenType.NEW, this.parseNewExpression.bind(this));
    this.registerPrefix(TokenType.THIS, this.parseThisExpression.bind(this));
  }

  private registerInfixes(): void {
    const ops = [TokenType.PLUS, TokenType.MINUS, TokenType.STAR, TokenType.SLASH, TokenType.PERCENT,
      TokenType.EQ_EQ, TokenType.NOT_EQ, TokenType.GREATER, TokenType.LESS,
      TokenType.GREATER_EQ, TokenType.LESS_EQ, TokenType.AND, TokenType.OR];
    for (const op of ops) {
      this.registerInfix(op, this.parseInfixExpression.bind(this));
    }
    this.registerInfix(TokenType.EQUALS, this.parseAssignmentExpression.bind(this));
    this.registerInfix(TokenType.LPAREN, this.parseCallExpression.bind(this));
    this.registerInfix(TokenType.DOT, this.parseMemberExpression.bind(this));
    this.registerInfix(TokenType.LBRACKET, this.parseIndexExpression.bind(this));
    this.registerInfix(TokenType.RANGE, this.parseRangeExpression.bind(this));
  }

  parse(): Program {
    const body: Statement[] = [];
    while (this.currentToken.type !== TokenType.EOF) {
      const stmt = this.parseStatement();
      if (stmt) body.push(stmt);
      this.nextToken();
    }
    return { kind: 'Program', body };
  }

  private parseStatement(): Statement | null {
    switch (this.currentToken.type) {
      case TokenType.LET: return this.parseLetStatement();
      case TokenType.FUNCTION: return this.parseFunctionDeclaration();
      case TokenType.RETURN: return this.parseReturnStatement();
      case TokenType.IF: return this.parseIfStatement();
      case TokenType.WHILE: return this.parseWhileStatement();
      case TokenType.FOR: return this.parseForStatement();
      case TokenType.CLASS: return this.parseClassDeclaration();
      case TokenType.IMPORT: return this.parseImportStatement();
      case TokenType.EXPORT: return this.parseExportStatement();
      default: return this.parseExpressionStatement();
    }
  }

  private parseLetStatement(): LetStatement {
    this.nextToken();
    const name: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.nextToken();

    // Optional type annotation: let x: Number = 42
    let typeAnnotation: XType | undefined;
    if (this.currentToken.type === TokenType.COLON) {
      this.nextToken();
      typeAnnotation = this.parseTypeAnnotation();
    }

    this.expectCurrent(TokenType.EQUALS);
    this.nextToken();
    const value = this.parseExpression(Precedence.LOWEST);
    return { kind: 'LetStatement', name, value, typeAnnotation };
  }

  private parseReturnStatement(): ReturnStatement {
    this.nextToken();
    if (this.currentToken.type === TokenType.EOF || this.currentToken.type === TokenType.RBRACE) {
      return { kind: 'ReturnStatement', value: null };
    }
    return { kind: 'ReturnStatement', value: this.parseExpression(Precedence.LOWEST) };
  }

  private parseExpressionStatement(): ExpressionStatement {
    return { kind: 'ExpressionStatement', expression: this.parseExpression(Precedence.LOWEST) };
  }

  private parseFunctionDeclaration(): FunctionDeclaration {
    this.nextToken();
    const name: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.expectPeek(TokenType.LPAREN);
    const params = this.parseFunctionParams();
    // After parseFunctionParams, currentToken is RPAREN
    this.nextToken(); // consume RPAREN
    // Optional return type: function foo(): Number { ... }
    let returnType: XType | undefined;
    if (this.currentToken.type === TokenType.COLON) {
      this.nextToken();
      returnType = this.parseTypeAnnotation();
    }
    this.expectCurrent(TokenType.LBRACE);
    this.nextToken();
    const body = this.parseBlockBody();
    return { kind: 'FunctionDeclaration', name, params, body, returnType };
  }

  private parseFunctionExpression(): FunctionExpression {
    this.nextToken();
    let params: Identifier[] = [];
    if (this.currentToken.type === TokenType.LPAREN) {
      params = this.parseFunctionParams();
    }
    // After parseFunctionParams, currentToken is RPAREN
    this.nextToken(); // consume RPAREN
    // Optional return type: function(): Number { ... }
    let returnType: XType | undefined;
    if (this.currentToken.type === TokenType.COLON) {
      this.nextToken();
      returnType = this.parseTypeAnnotation();
    }
    this.expectCurrent(TokenType.LBRACE);
    this.nextToken();
    return { kind: 'FunctionExpression', params, body: this.parseBlockBody(), returnType };
  }

  private parseFunctionParams(): Identifier[] {
    this.nextToken();
    const params: Identifier[] = [];
    if (this.currentToken.type === TokenType.RPAREN) return params;

    params.push(this.parseParamIdentifier());
    // After parseParamIdentifier, currentToken is already at COMMA or RPAREN

    while (this.currentToken.type === TokenType.COMMA) {
      this.nextToken(); // skip COMMA
      params.push(this.parseParamIdentifier());
      // After parseParamIdentifier, currentToken is already at COMMA or RPAREN
    }
    return params;
  }

  private parseParamIdentifier(): Identifier {
    const ident: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    // Optional param type annotation: (a: Number, b: String)
    if (this.peekToken.type === TokenType.COLON) {
      this.nextToken(); // consume identifier name
      this.nextToken(); // consume COLON
      ident.typeAnnotation = this.parseTypeAnnotation();
      // parseTypeAnnotation already advances past type name to COMMA or RPAREN
    } else {
      // No type annotation, just advance past bare identifier
      this.nextToken();
    }
    return ident;
  }

  private parseTypeAnnotation(): XType {
    const typeName = this.currentToken.lexeme;
    let result: XType;

    switch (typeName) {
      case 'Number': result = { kind: 'NumberType' }; break;
      case 'String': result = { kind: 'StringType' }; break;
      case 'Boolean': result = { kind: 'BooleanType' }; break;
      case 'Null': result = { kind: 'NullType' }; break;
      case 'Any': result = { kind: 'AnyType' }; break;
      case 'List': {
        // List type with optional element type: List, List<Number>, List<String>
        if (this.peekToken.type === TokenType.LESS) {
          this.nextToken(); // consume 'List'
          this.nextToken(); // consume '<'
          const elemType = this.parseTypeAnnotation();
          // parseTypeAnnotation already consumed the element type token
          this.expectCurrent(TokenType.GREATER);
          this.nextToken(); // consume '>'
          return { kind: 'ListType', elementType: elemType };
        }
        result = { kind: 'ListType', elementType: { kind: 'AnyType' } };
        break;
      }
      case 'Object': result = { kind: 'ObjectType' }; break;
      default:
        // Custom type name
        result = { kind: 'CustomType', name: typeName };
        break;
    }

    // Advance past the type name token
    this.nextToken();
    return result;
  }

  private parseBlockBody(): Statement[] {
    const body: Statement[] = [];
    while (this.currentToken.type !== TokenType.RBRACE && this.currentToken.type !== TokenType.EOF) {
      const stmt = this.parseStatement();
      if (stmt) body.push(stmt);
      this.nextToken();
    }
    return body;
  }

  // ─── Class parsing ──────────────────────────────────────────────

  private parseClassDeclaration(): ClassDeclaration {
    this.nextToken(); // consume CLASS
    const name: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.expectPeek(TokenType.LBRACE);
    this.nextToken(); // consume LBRACE

    const properties: LetStatement[] = [];
    const methods: FunctionDeclaration[] = [];

    while (this.currentToken.type !== TokenType.RBRACE && this.currentToken.type !== TokenType.EOF) {
      if (this.currentToken.type === TokenType.LET) {
        properties.push(this.parseClassProperty());
        // parseClassProperty already leaves currentToken at the next member or RBRACE
      } else if (this.currentToken.type === TokenType.FUNCTION) {
        methods.push(this.parseFunctionDeclaration());
        this.nextToken(); // advance past function's closing RBRACE to next member
      } else {
        throw new Error(`Unexpected token in class body: ${this.currentToken.lexeme} at line ${this.currentToken.line}`);
      }
    }

    return { kind: 'ClassDeclaration', name, properties, methods };
  }

  // ─── Import / Export parsing ────────────────────────────────────

  private parseImportStatement(): ImportStatement {
    this.nextToken(); // consume IMPORT
    let symbols: Identifier[] | null = null;

    if (this.currentToken.type === TokenType.LBRACE) {
      symbols = [];
      this.nextToken(); // consume {
      this.parseImportSymbolList(symbols);
      // currentToken is RBRACE, peekToken should be FROM
      this.expectPeek(TokenType.FROM); // consumes FROM, now currentToken=FROM
      this.nextToken(); // advance to STRING
    }

    // Parse source path string
    if (this.currentToken.type !== TokenType.STRING) {
      throw new Error(`Expected string literal for import path, got ${this.currentToken.type} at line ${this.currentToken.line}`);
    }
    const source = this.currentToken.value as string;

    return { kind: 'ImportStatement', symbols, source };
  }

  private parseImportSymbolList(symbols: Identifier[]): void {
    while (this.currentToken.type !== TokenType.RBRACE && this.currentToken.type !== TokenType.EOF) {
      if (this.currentToken.type === TokenType.IDENTIFIER) {
        symbols.push({ kind: 'Identifier', value: this.currentToken.lexeme });
      } else if (this.currentToken.type !== TokenType.COMMA) {
        throw new Error(`Expected identifier in import list but got ${this.currentToken.type} at line ${this.currentToken.line}`);
      }
      this.nextToken();
    }
  }

  private parseExportStatement(): ExportStatement {
    this.nextToken(); // consume EXPORT

    let declaration: LetStatement | FunctionDeclaration | ClassDeclaration;
    switch (this.currentToken.type) {
      case TokenType.LET:
        declaration = this.parseLetStatement();
        break;
      case TokenType.FUNCTION:
        declaration = this.parseFunctionDeclaration();
        break;
      case TokenType.CLASS:
        declaration = this.parseClassDeclaration();
        break;
      default:
        throw new Error(`Cannot export '${this.currentToken.type}' at line ${this.currentToken.line}`);
    }

    return { kind: 'ExportStatement', declaration };
  }

  private parseClassProperty(): LetStatement {
    this.nextToken(); // consume LET
    const name: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.nextToken(); // advance past identifier

    // Optional type annotation: let name: String
    let typeAnnotation: XType | undefined;
    if (this.currentToken.type === TokenType.COLON) {
      this.nextToken(); // consume COLON
      typeAnnotation = this.parseTypeAnnotation();
      // parseTypeAnnotation already advances past the type name
    }

    // Class properties have no initializer, use null placeholder
    return { kind: 'LetStatement', name, value: { kind: 'NullLiteral', value: null }, typeAnnotation };
  }

  // ─── New expression ─────────────────────────────────────────────

  private parseNewExpression(): NewExpression {
    this.nextToken(); // consume NEW
    const className: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.expectPeek(TokenType.LPAREN);
    this.nextToken(); // consume LPAREN

    const args: Expression[] = [];
    if (this.currentToken.type !== TokenType.RPAREN) {
      args.push(this.parseExpression(Precedence.LOWEST));
      this.nextToken();
      while (this.currentToken.type === TokenType.COMMA) {
        this.nextToken();
        args.push(this.parseExpression(Precedence.LOWEST));
        this.nextToken();
      }
    }
    // currentToken is RPAREN after the loop exits

    return { kind: 'NewExpression', className, args };
  }

  // ─── This expression ────────────────────────────────────────────

  private parseThisExpression(): ThisExpression {
    return { kind: 'ThisExpression' };
  }

  private parseIfStatement(): IfStatement {
    this.nextToken();
    const condition = this.parseExpression(Precedence.LOWEST);
    this.expectPeek(TokenType.LBRACE);
    this.nextToken();
    const consequence = this.parseBlockBody();
    let alternative: Statement[] | null = null;
    if (this.peekToken.type === TokenType.ELSE) {
      this.nextToken();
      this.nextToken();
      if (this.currentToken.type === TokenType.IF) {
        alternative = [this.parseIfStatement()];
      } else {
        if (this.currentToken.type !== TokenType.LBRACE) {
          throw new Error(`Expected '{' after else but got ${this.currentToken.type}`);
        }
        this.nextToken();
        alternative = this.parseBlockBody();
      }
    }
    return { kind: 'IfStatement', condition, consequence, alternative };
  }

  private parseWhileStatement(): WhileStatement {
    this.nextToken();
    const condition = this.parseExpression(Precedence.LOWEST);
    this.expectPeek(TokenType.LBRACE);
    this.nextToken();
    return { kind: 'WhileStatement', condition, body: this.parseBlockBody() };
  }

  private parseForStatement(): ForStatement {
    this.nextToken();
    const variable: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.expectPeek(TokenType.IN);
    this.nextToken();
    const iterable = this.parseExpression(Precedence.LOWEST);
    this.expectPeek(TokenType.LBRACE);
    this.nextToken();
    return { kind: 'ForStatement', variable, iterable, body: this.parseBlockBody() };
  }

  private parseExpression(precedence: Precedence): Expression {
    const prefixFn = this.prefixParseFns.get(this.currentToken.type);
    if (!prefixFn) {
      throw new Error(`Unexpected token: ${this.currentToken.lexeme} at line ${this.currentToken.line}`);
    }
    let left = prefixFn();
    while (this.peekToken.type !== TokenType.EOF && precedence < this.peekPrecedence()) {
      const infixFn = this.infixParseFns.get(this.peekToken.type);
      if (!infixFn) return left;
      this.nextToken();
      left = infixFn(left);
    }
    return left;
  }

  private parseGroupedExpression(): Expression {
    this.nextToken();
    const expr = this.parseExpression(Precedence.LOWEST);
    this.expectPeek(TokenType.RPAREN);
    return expr;
  }

  private parseListLiteral(): Expression {
    this.nextToken();
    const elements: Expression[] = [];
    if (this.currentToken.type === TokenType.RBRACKET) return { kind: 'ListLiteral', elements };
    elements.push(this.parseExpression(Precedence.LOWEST));
    this.nextToken();
    while (this.currentToken.type === TokenType.COMMA) {
      this.nextToken();
      elements.push(this.parseExpression(Precedence.LOWEST));
      this.nextToken();
    }
    return { kind: 'ListLiteral', elements };
  }

  private parseObjectLiteral(): Expression {
    this.nextToken();
    const properties = new Map<string, Expression>();
    while (this.currentToken.type !== TokenType.RBRACE && this.currentToken.type !== TokenType.EOF) {
      const key = this.currentToken.lexeme;
      this.nextToken();
      this.nextToken();
      properties.set(key, this.parseExpression(Precedence.LOWEST));
      this.nextToken();
      if (this.currentToken.type === TokenType.COMMA) this.nextToken();
    }
    return { kind: 'ObjectLiteral', properties };
  }

  private parsePrefixExpression(): Expression {
    const operator = this.currentToken.lexeme;
    this.nextToken();
    return { kind: 'PrefixExpression', operator, right: this.parseExpression(Precedence.PREFIX) };
  }

  private parseInfixExpression(left: Expression): Expression {
    const operator = this.currentToken.lexeme;
    const precedence = this.currentPrecedence();
    this.nextToken();
    return { kind: 'InfixExpression', left, operator, right: this.parseExpression(precedence) };
  }

  private parseAssignmentExpression(left: Expression): Expression {
    this.nextToken();
    return { kind: 'AssignmentExpression', target: left, value: this.parseExpression(Precedence.LOWEST) };
  }

  private parseCallExpression(callee: Expression): Expression {
    this.nextToken();
    const args: Expression[] = [];
    if (this.currentToken.type !== TokenType.RPAREN) {
      args.push(this.parseExpression(Precedence.LOWEST));
      this.nextToken();
      while (this.currentToken.type === TokenType.COMMA) {
        this.nextToken();
        args.push(this.parseExpression(Precedence.LOWEST));
        this.nextToken();
      }
    }
    return { kind: 'CallExpression', callee, args };
  }

  private parseMemberExpression(object: Expression): Expression {
    this.nextToken();
    return { kind: 'MemberExpression', object, property: { kind: 'Identifier', value: this.currentToken.lexeme } };
  }

  private parseIndexExpression(object: Expression): Expression {
    this.nextToken();
    const index = this.parseExpression(Precedence.LOWEST);
    this.expectPeek(TokenType.RBRACKET);
    return { kind: 'IndexExpression', object, index };
  }

  private parseRangeExpression(start: Expression): Expression {
    this.nextToken();
    return { kind: 'RangeExpression', start, end: this.parseExpression(Precedence.LOWEST) };
  }

  private nextToken(): void {
    this.currentToken = this.peekToken;
    this.peekToken = this.tokens[++this.position] || this.tokens[this.tokens.length - 1];
  }

  private expectPeek(type: TokenType): void {
    if (this.peekToken.type === type) { this.nextToken(); return; }
    throw new Error(`Expected ${type} but got ${this.peekToken.type} at line ${this.peekToken.line}`);
  }

  private expectCurrent(type: TokenType): void {
    if (this.currentToken.type !== type) {
      throw new Error(`Expected ${type} but got ${this.currentToken.type} at line ${this.currentToken.line}`);
    }
  }

  private currentPrecedence(): Precedence {
    return PRECEDENCES[this.currentToken.type] || Precedence.LOWEST;
  }

  private peekPrecedence(): Precedence {
    return PRECEDENCES[this.peekToken.type] || Precedence.LOWEST;
  }

  private registerPrefix(type: TokenType, fn: PrefixParseFn): void {
    this.prefixParseFns.set(type, fn);
  }

  private registerInfix(type: TokenType, fn: InfixParseFn): void {
    this.infixParseFns.set(type, fn);
  }
}