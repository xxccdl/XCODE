#!/usr/bin/env node

// src/cli/index.ts
import { Command } from "commander";

// src/cli/commands/init.ts
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

// src/utils/config.ts
function getDefaultConfig(name) {
  return { name, version: "0.1.0", main: "main.xc", dependencies: {} };
}

// src/utils/logger.ts
import * as iconv from "iconv-lite";
function safeWrite(stream, msg) {
  if (process.platform === "win32") {
    stream.write(iconv.encode(msg, "gb2312"));
  } else {
    stream.write(msg);
  }
}
var logger = {
  info(msg) {
    safeWrite(process.stdout, `\x1B[36m[INFO]\x1B[0m ${msg}
`);
  },
  warn(msg) {
    safeWrite(process.stderr, `\x1B[33m[WARN]\x1B[0m ${msg}
`);
  },
  error(msg) {
    safeWrite(process.stderr, `\x1B[31m[ERROR]\x1B[0m ${msg}
`);
  },
  success(msg) {
    safeWrite(process.stdout, `\x1B[32m${msg}\x1B[0m
`);
  }
};

// src/cli/commands/init.ts
function initProject(name, cwd) {
  const projectDir = join(cwd, name);
  mkdirSync(projectDir, { recursive: true });
  mkdirSync(join(projectDir, "src"), { recursive: true });
  writeFileSync(join(projectDir, "xcode.config.json"), JSON.stringify(getDefaultConfig(name), null, 2), "utf-8");
  const mainContent = [
    'print("Hello, XCODE!")',
    "",
    'let name = "XCODE User"',
    'print("Welcome, " + name + "!")',
    ""
  ].join("\n");
  writeFileSync(join(projectDir, "src", "main.xc"), mainContent, "utf-8");
  logger.success(`Project "${name}" created successfully!`);
  logger.info(`  cd ${name}`);
  logger.info("  xcode run src/main.xc");
}

// src/cli/commands/compile.ts
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// src/compiler/lexer/tokens.ts
var KEYWORDS = {
  "let": "LET" /* LET */,
  "function": "FUNCTION" /* FUNCTION */,
  "if": "IF" /* IF */,
  "else": "ELSE" /* ELSE */,
  "while": "WHILE" /* WHILE */,
  "for": "FOR" /* FOR */,
  "in": "IN" /* IN */,
  "return": "RETURN" /* RETURN */,
  "true": "TRUE" /* TRUE */,
  "false": "FALSE" /* FALSE */,
  "null": "NULL" /* NULL */,
  "class": "CLASS" /* CLASS */,
  "new": "NEW" /* NEW */,
  "this": "THIS" /* THIS */,
  "import": "IMPORT" /* IMPORT */,
  "from": "FROM" /* FROM */,
  "export": "EXPORT" /* EXPORT */
};

// src/compiler/lexer/tokenizer.ts
var Tokenizer = class {
  source;
  tokens = [];
  start = 0;
  current = 0;
  line = 1;
  column = 1;
  constructor(source) {
    this.source = source;
  }
  tokenize() {
    while (!this.isAtEnd()) {
      this.start = this.current;
      this.scanToken();
    }
    this.tokens.push(this.makeToken("EOF" /* EOF */, "", null));
    return this.tokens;
  }
  scanToken() {
    const c = this.advance();
    switch (c) {
      case "(":
        this.addToken("LPAREN" /* LPAREN */);
        break;
      case ")":
        this.addToken("RPAREN" /* RPAREN */);
        break;
      case "{":
        this.addToken("LBRACE" /* LBRACE */);
        break;
      case "}":
        this.addToken("RBRACE" /* RBRACE */);
        break;
      case "[":
        this.addToken("LBRACKET" /* LBRACKET */);
        break;
      case "]":
        this.addToken("RBRACKET" /* RBRACKET */);
        break;
      case ",":
        this.addToken("COMMA" /* COMMA */);
        break;
      case ".":
        this.handleDot();
        break;
      case ":":
        this.addToken("COLON" /* COLON */);
        break;
      case ";":
        this.addToken("SEMICOLON" /* SEMICOLON */);
        break;
      case "+":
        this.addToken("PLUS" /* PLUS */);
        break;
      case "-":
        this.addToken("MINUS" /* MINUS */);
        break;
      case "*":
        this.addToken("STAR" /* STAR */);
        break;
      case "%":
        this.addToken("PERCENT" /* PERCENT */);
        break;
      case "/":
        this.handleSlash();
        break;
      case "!":
        this.addToken(this.match("=") ? "NOT_EQ" /* NOT_EQ */ : "NOT" /* NOT */);
        break;
      case "=":
        this.addToken(this.match("=") ? "EQ_EQ" /* EQ_EQ */ : "EQUALS" /* EQUALS */);
        break;
      case ">":
        this.addToken(this.match("=") ? "GREATER_EQ" /* GREATER_EQ */ : "GREATER" /* GREATER */);
        break;
      case "<":
        this.addToken(this.match("=") ? "LESS_EQ" /* LESS_EQ */ : "LESS" /* LESS */);
        break;
      case "&":
        if (this.match("&")) this.addToken("AND" /* AND */);
        break;
      case "|":
        if (this.match("|")) this.addToken("OR" /* OR */);
        break;
      case '"':
        this.handleString();
        break;
      case " ":
      case "\r":
      case "	":
        break;
      case "\n":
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
  handleDot() {
    if (this.match(".")) {
      this.addToken("RANGE" /* RANGE */);
    } else {
      this.addToken("DOT" /* DOT */);
    }
  }
  handleSlash() {
    if (this.match("/")) {
      while (this.peek() !== "\n" && !this.isAtEnd()) {
        this.advance();
      }
    } else if (this.match("*")) {
      while (!this.isAtEnd()) {
        if (this.peek() === "*" && this.peekNext() === "/") {
          this.advance();
          this.advance();
          return;
        }
        if (this.peek() === "\n") {
          this.line++;
          this.column = 1;
        }
        this.advance();
      }
    } else {
      this.addToken("SLASH" /* SLASH */);
    }
  }
  handleString() {
    let value = "";
    while (this.peek() !== '"' && !this.isAtEnd()) {
      if (this.peek() === "\n") {
        this.line++;
        this.column = 1;
      }
      if (this.peek() === "\\" && this.peekNext() === '"') {
        this.advance();
        value += '"';
        this.advance();
        continue;
      }
      value += this.advance();
    }
    if (this.isAtEnd()) return;
    this.advance();
    this.addTokenWithValue("STRING" /* STRING */, value);
  }
  handleNumber() {
    while (this.isDigit(this.peek())) {
      this.advance();
    }
    if (this.peek() === "." && this.isDigit(this.peekNext())) {
      this.advance();
      while (this.isDigit(this.peek())) {
        this.advance();
      }
    }
    const lexeme = this.source.slice(this.start, this.current);
    this.addTokenWithValue("NUMBER" /* NUMBER */, Number(lexeme));
  }
  handleIdentifier() {
    while (this.isAlphaNumeric(this.peek())) {
      this.advance();
    }
    const lexeme = this.source.slice(this.start, this.current);
    const keywordType = KEYWORDS[lexeme];
    if (keywordType) {
      if (keywordType === "TRUE" /* TRUE */) this.addTokenWithValue("TRUE" /* TRUE */, true);
      else if (keywordType === "FALSE" /* FALSE */) this.addTokenWithValue("FALSE" /* FALSE */, false);
      else if (keywordType === "NULL" /* NULL */) this.addTokenWithValue("NULL" /* NULL */, null);
      else this.addToken(keywordType);
    } else {
      this.addTokenWithValue("IDENTIFIER" /* IDENTIFIER */, lexeme);
    }
  }
  advance() {
    const c = this.source[this.current];
    this.current++;
    this.column++;
    return c;
  }
  peek() {
    if (this.isAtEnd()) return "\0";
    return this.source[this.current];
  }
  peekNext() {
    if (this.current + 1 >= this.source.length) return "\0";
    return this.source[this.current + 1];
  }
  match(expected) {
    if (this.isAtEnd()) return false;
    if (this.source[this.current] !== expected) return false;
    this.current++;
    this.column++;
    return true;
  }
  isAtEnd() {
    return this.current >= this.source.length;
  }
  isDigit(c) {
    return c >= "0" && c <= "9";
  }
  isAlpha(c) {
    return c >= "a" && c <= "z" || c >= "A" && c <= "Z" || c === "_";
  }
  isAlphaNumeric(c) {
    return this.isAlpha(c) || this.isDigit(c);
  }
  addToken(type) {
    const lexeme = this.source.slice(this.start, this.current);
    this.tokens.push({ type, lexeme, value: lexeme, line: this.line, column: this.column - lexeme.length });
  }
  addTokenWithValue(type, value) {
    const lexeme = this.source.slice(this.start, this.current);
    this.tokens.push({ type, lexeme, value, line: this.line, column: this.column - lexeme.length });
  }
  makeToken(type, lexeme, value) {
    return { type, lexeme, value, line: this.line, column: this.column };
  }
};

// src/compiler/parser/parser.ts
var PRECEDENCES = {
  ["EQUALS" /* EQUALS */]: 1 /* ASSIGN */,
  ["AND" /* AND */]: 2 /* LOGICAL */,
  ["OR" /* OR */]: 2 /* LOGICAL */,
  ["EQ_EQ" /* EQ_EQ */]: 3 /* EQUALS */,
  ["NOT_EQ" /* NOT_EQ */]: 3 /* EQUALS */,
  ["GREATER" /* GREATER */]: 4 /* COMPARISON */,
  ["LESS" /* LESS */]: 4 /* COMPARISON */,
  ["GREATER_EQ" /* GREATER_EQ */]: 4 /* COMPARISON */,
  ["LESS_EQ" /* LESS_EQ */]: 4 /* COMPARISON */,
  ["PLUS" /* PLUS */]: 5 /* SUM */,
  ["MINUS" /* MINUS */]: 5 /* SUM */,
  ["STAR" /* STAR */]: 6 /* PRODUCT */,
  ["SLASH" /* SLASH */]: 6 /* PRODUCT */,
  ["PERCENT" /* PERCENT */]: 6 /* PRODUCT */,
  ["LPAREN" /* LPAREN */]: 8 /* CALL */,
  ["DOT" /* DOT */]: 9 /* MEMBER */,
  ["LBRACKET" /* LBRACKET */]: 9 /* MEMBER */,
  ["RANGE" /* RANGE */]: 4 /* COMPARISON */
};
var Parser = class {
  tokens;
  position = -1;
  currentToken;
  peekToken;
  prefixParseFns = /* @__PURE__ */ new Map();
  infixParseFns = /* @__PURE__ */ new Map();
  constructor(source) {
    const tokenizer = new Tokenizer(source);
    this.tokens = tokenizer.tokenize();
    this.nextToken();
    this.nextToken();
    this.registerPrefixes();
    this.registerInfixes();
  }
  registerPrefixes() {
    this.registerPrefix("IDENTIFIER" /* IDENTIFIER */, () => ({ kind: "Identifier", value: this.currentToken.lexeme }));
    this.registerPrefix("NUMBER" /* NUMBER */, () => ({ kind: "NumberLiteral", value: this.currentToken.value }));
    this.registerPrefix("STRING" /* STRING */, () => ({ kind: "StringLiteral", value: this.currentToken.value }));
    this.registerPrefix("TRUE" /* TRUE */, () => ({ kind: "BooleanLiteral", value: true }));
    this.registerPrefix("FALSE" /* FALSE */, () => ({ kind: "BooleanLiteral", value: false }));
    this.registerPrefix("NULL" /* NULL */, () => ({ kind: "NullLiteral", value: null }));
    this.registerPrefix("LPAREN" /* LPAREN */, this.parseGroupedExpression.bind(this));
    this.registerPrefix("LBRACKET" /* LBRACKET */, this.parseListLiteral.bind(this));
    this.registerPrefix("LBRACE" /* LBRACE */, this.parseObjectLiteral.bind(this));
    this.registerPrefix("MINUS" /* MINUS */, this.parsePrefixExpression.bind(this));
    this.registerPrefix("NOT" /* NOT */, this.parsePrefixExpression.bind(this));
    this.registerPrefix("FUNCTION" /* FUNCTION */, this.parseFunctionExpression.bind(this));
    this.registerPrefix("NEW" /* NEW */, this.parseNewExpression.bind(this));
    this.registerPrefix("THIS" /* THIS */, this.parseThisExpression.bind(this));
  }
  registerInfixes() {
    const ops = [
      "PLUS" /* PLUS */,
      "MINUS" /* MINUS */,
      "STAR" /* STAR */,
      "SLASH" /* SLASH */,
      "PERCENT" /* PERCENT */,
      "EQ_EQ" /* EQ_EQ */,
      "NOT_EQ" /* NOT_EQ */,
      "GREATER" /* GREATER */,
      "LESS" /* LESS */,
      "GREATER_EQ" /* GREATER_EQ */,
      "LESS_EQ" /* LESS_EQ */,
      "AND" /* AND */,
      "OR" /* OR */
    ];
    for (const op of ops) {
      this.registerInfix(op, this.parseInfixExpression.bind(this));
    }
    this.registerInfix("EQUALS" /* EQUALS */, this.parseAssignmentExpression.bind(this));
    this.registerInfix("LPAREN" /* LPAREN */, this.parseCallExpression.bind(this));
    this.registerInfix("DOT" /* DOT */, this.parseMemberExpression.bind(this));
    this.registerInfix("LBRACKET" /* LBRACKET */, this.parseIndexExpression.bind(this));
    this.registerInfix("RANGE" /* RANGE */, this.parseRangeExpression.bind(this));
  }
  parse() {
    const body = [];
    while (this.currentToken.type !== "EOF" /* EOF */) {
      const stmt = this.parseStatement();
      if (stmt) body.push(stmt);
      this.nextToken();
    }
    return { kind: "Program", body };
  }
  parseStatement() {
    switch (this.currentToken.type) {
      case "LET" /* LET */:
        return this.parseLetStatement();
      case "FUNCTION" /* FUNCTION */:
        return this.parseFunctionDeclaration();
      case "RETURN" /* RETURN */:
        return this.parseReturnStatement();
      case "IF" /* IF */:
        return this.parseIfStatement();
      case "WHILE" /* WHILE */:
        return this.parseWhileStatement();
      case "FOR" /* FOR */:
        return this.parseForStatement();
      case "CLASS" /* CLASS */:
        return this.parseClassDeclaration();
      case "IMPORT" /* IMPORT */:
        return this.parseImportStatement();
      case "EXPORT" /* EXPORT */:
        return this.parseExportStatement();
      default:
        return this.parseExpressionStatement();
    }
  }
  parseLetStatement() {
    this.nextToken();
    const name = { kind: "Identifier", value: this.currentToken.lexeme };
    this.nextToken();
    let typeAnnotation;
    if (this.currentToken.type === "COLON" /* COLON */) {
      this.nextToken();
      typeAnnotation = this.parseTypeAnnotation();
    }
    this.expectCurrent("EQUALS" /* EQUALS */);
    this.nextToken();
    const value = this.parseExpression(0 /* LOWEST */);
    return { kind: "LetStatement", name, value, typeAnnotation };
  }
  parseReturnStatement() {
    this.nextToken();
    if (this.currentToken.type === "EOF" /* EOF */ || this.currentToken.type === "RBRACE" /* RBRACE */) {
      return { kind: "ReturnStatement", value: null };
    }
    return { kind: "ReturnStatement", value: this.parseExpression(0 /* LOWEST */) };
  }
  parseExpressionStatement() {
    return { kind: "ExpressionStatement", expression: this.parseExpression(0 /* LOWEST */) };
  }
  parseFunctionDeclaration() {
    this.nextToken();
    const name = { kind: "Identifier", value: this.currentToken.lexeme };
    this.expectPeek("LPAREN" /* LPAREN */);
    const params = this.parseFunctionParams();
    this.nextToken();
    let returnType;
    if (this.currentToken.type === "COLON" /* COLON */) {
      this.nextToken();
      returnType = this.parseTypeAnnotation();
    }
    this.expectCurrent("LBRACE" /* LBRACE */);
    this.nextToken();
    const body = this.parseBlockBody();
    return { kind: "FunctionDeclaration", name, params, body, returnType };
  }
  parseFunctionExpression() {
    this.nextToken();
    let params = [];
    if (this.currentToken.type === "LPAREN" /* LPAREN */) {
      params = this.parseFunctionParams();
    }
    this.nextToken();
    let returnType;
    if (this.currentToken.type === "COLON" /* COLON */) {
      this.nextToken();
      returnType = this.parseTypeAnnotation();
    }
    this.expectCurrent("LBRACE" /* LBRACE */);
    this.nextToken();
    return { kind: "FunctionExpression", params, body: this.parseBlockBody(), returnType };
  }
  parseFunctionParams() {
    this.nextToken();
    const params = [];
    if (this.currentToken.type === "RPAREN" /* RPAREN */) return params;
    params.push(this.parseParamIdentifier());
    while (this.currentToken.type === "COMMA" /* COMMA */) {
      this.nextToken();
      params.push(this.parseParamIdentifier());
    }
    return params;
  }
  parseParamIdentifier() {
    const ident = { kind: "Identifier", value: this.currentToken.lexeme };
    if (this.peekToken.type === "COLON" /* COLON */) {
      this.nextToken();
      this.nextToken();
      ident.typeAnnotation = this.parseTypeAnnotation();
    } else {
      this.nextToken();
    }
    return ident;
  }
  parseTypeAnnotation() {
    const typeName = this.currentToken.lexeme;
    let result;
    switch (typeName) {
      case "Number":
        result = { kind: "NumberType" };
        break;
      case "String":
        result = { kind: "StringType" };
        break;
      case "Boolean":
        result = { kind: "BooleanType" };
        break;
      case "Null":
        result = { kind: "NullType" };
        break;
      case "Any":
        result = { kind: "AnyType" };
        break;
      case "List": {
        if (this.peekToken.type === "LESS" /* LESS */) {
          this.nextToken();
          this.nextToken();
          const elemType = this.parseTypeAnnotation();
          this.expectCurrent("GREATER" /* GREATER */);
          this.nextToken();
          return { kind: "ListType", elementType: elemType };
        }
        result = { kind: "ListType", elementType: { kind: "AnyType" } };
        break;
      }
      case "Object":
        result = { kind: "ObjectType" };
        break;
      default:
        result = { kind: "CustomType", name: typeName };
        break;
    }
    this.nextToken();
    return result;
  }
  parseBlockBody() {
    const body = [];
    while (this.currentToken.type !== "RBRACE" /* RBRACE */ && this.currentToken.type !== "EOF" /* EOF */) {
      const stmt = this.parseStatement();
      if (stmt) body.push(stmt);
      this.nextToken();
    }
    return body;
  }
  // ─── Class parsing ──────────────────────────────────────────────
  parseClassDeclaration() {
    this.nextToken();
    const name = { kind: "Identifier", value: this.currentToken.lexeme };
    this.expectPeek("LBRACE" /* LBRACE */);
    this.nextToken();
    const properties = [];
    const methods = [];
    while (this.currentToken.type !== "RBRACE" /* RBRACE */ && this.currentToken.type !== "EOF" /* EOF */) {
      if (this.currentToken.type === "LET" /* LET */) {
        properties.push(this.parseClassProperty());
      } else if (this.currentToken.type === "FUNCTION" /* FUNCTION */) {
        methods.push(this.parseFunctionDeclaration());
        this.nextToken();
      } else {
        throw new Error(`Unexpected token in class body: ${this.currentToken.lexeme} at line ${this.currentToken.line}`);
      }
    }
    return { kind: "ClassDeclaration", name, properties, methods };
  }
  // ─── Import / Export parsing ────────────────────────────────────
  parseImportStatement() {
    this.nextToken();
    let symbols = null;
    if (this.currentToken.type === "LBRACE" /* LBRACE */) {
      symbols = [];
      this.nextToken();
      this.parseImportSymbolList(symbols);
      this.expectPeek("FROM" /* FROM */);
      this.nextToken();
    }
    if (this.currentToken.type !== "STRING" /* STRING */) {
      throw new Error(`Expected string literal for import path, got ${this.currentToken.type} at line ${this.currentToken.line}`);
    }
    const source = this.currentToken.value;
    return { kind: "ImportStatement", symbols, source };
  }
  parseImportSymbolList(symbols) {
    while (this.currentToken.type !== "RBRACE" /* RBRACE */ && this.currentToken.type !== "EOF" /* EOF */) {
      if (this.currentToken.type === "IDENTIFIER" /* IDENTIFIER */) {
        symbols.push({ kind: "Identifier", value: this.currentToken.lexeme });
      } else if (this.currentToken.type !== "COMMA" /* COMMA */) {
        throw new Error(`Expected identifier in import list but got ${this.currentToken.type} at line ${this.currentToken.line}`);
      }
      this.nextToken();
    }
  }
  parseExportStatement() {
    this.nextToken();
    let declaration;
    switch (this.currentToken.type) {
      case "LET" /* LET */:
        declaration = this.parseLetStatement();
        break;
      case "FUNCTION" /* FUNCTION */:
        declaration = this.parseFunctionDeclaration();
        break;
      case "CLASS" /* CLASS */:
        declaration = this.parseClassDeclaration();
        break;
      default:
        throw new Error(`Cannot export '${this.currentToken.type}' at line ${this.currentToken.line}`);
    }
    return { kind: "ExportStatement", declaration };
  }
  parseClassProperty() {
    this.nextToken();
    const name = { kind: "Identifier", value: this.currentToken.lexeme };
    this.nextToken();
    let typeAnnotation;
    if (this.currentToken.type === "COLON" /* COLON */) {
      this.nextToken();
      typeAnnotation = this.parseTypeAnnotation();
    }
    return { kind: "LetStatement", name, value: { kind: "NullLiteral", value: null }, typeAnnotation };
  }
  // ─── New expression ─────────────────────────────────────────────
  parseNewExpression() {
    this.nextToken();
    const className = { kind: "Identifier", value: this.currentToken.lexeme };
    this.expectPeek("LPAREN" /* LPAREN */);
    this.nextToken();
    const args = [];
    if (this.currentToken.type !== "RPAREN" /* RPAREN */) {
      args.push(this.parseExpression(0 /* LOWEST */));
      this.nextToken();
      while (this.currentToken.type === "COMMA" /* COMMA */) {
        this.nextToken();
        args.push(this.parseExpression(0 /* LOWEST */));
        this.nextToken();
      }
    }
    return { kind: "NewExpression", className, args };
  }
  // ─── This expression ────────────────────────────────────────────
  parseThisExpression() {
    return { kind: "ThisExpression" };
  }
  parseIfStatement() {
    this.nextToken();
    const condition = this.parseExpression(0 /* LOWEST */);
    this.expectPeek("LBRACE" /* LBRACE */);
    this.nextToken();
    const consequence = this.parseBlockBody();
    let alternative = null;
    if (this.peekToken.type === "ELSE" /* ELSE */) {
      this.nextToken();
      this.nextToken();
      if (this.currentToken.type === "IF" /* IF */) {
        alternative = [this.parseIfStatement()];
      } else {
        if (this.currentToken.type !== "LBRACE" /* LBRACE */) {
          throw new Error(`Expected '{' after else but got ${this.currentToken.type}`);
        }
        this.nextToken();
        alternative = this.parseBlockBody();
      }
    }
    return { kind: "IfStatement", condition, consequence, alternative };
  }
  parseWhileStatement() {
    this.nextToken();
    const condition = this.parseExpression(0 /* LOWEST */);
    this.expectPeek("LBRACE" /* LBRACE */);
    this.nextToken();
    return { kind: "WhileStatement", condition, body: this.parseBlockBody() };
  }
  parseForStatement() {
    this.nextToken();
    const variable = { kind: "Identifier", value: this.currentToken.lexeme };
    this.expectPeek("IN" /* IN */);
    this.nextToken();
    const iterable = this.parseExpression(0 /* LOWEST */);
    this.expectPeek("LBRACE" /* LBRACE */);
    this.nextToken();
    return { kind: "ForStatement", variable, iterable, body: this.parseBlockBody() };
  }
  parseExpression(precedence) {
    const prefixFn = this.prefixParseFns.get(this.currentToken.type);
    if (!prefixFn) {
      throw new Error(`Unexpected token: ${this.currentToken.lexeme} at line ${this.currentToken.line}`);
    }
    let left = prefixFn();
    while (this.peekToken.type !== "EOF" /* EOF */ && precedence < this.peekPrecedence()) {
      const infixFn = this.infixParseFns.get(this.peekToken.type);
      if (!infixFn) return left;
      this.nextToken();
      left = infixFn(left);
    }
    return left;
  }
  parseGroupedExpression() {
    this.nextToken();
    const expr = this.parseExpression(0 /* LOWEST */);
    this.expectPeek("RPAREN" /* RPAREN */);
    return expr;
  }
  parseListLiteral() {
    this.nextToken();
    const elements = [];
    if (this.currentToken.type === "RBRACKET" /* RBRACKET */) return { kind: "ListLiteral", elements };
    elements.push(this.parseExpression(0 /* LOWEST */));
    this.nextToken();
    while (this.currentToken.type === "COMMA" /* COMMA */) {
      this.nextToken();
      elements.push(this.parseExpression(0 /* LOWEST */));
      this.nextToken();
    }
    return { kind: "ListLiteral", elements };
  }
  parseObjectLiteral() {
    this.nextToken();
    const properties = /* @__PURE__ */ new Map();
    while (this.currentToken.type !== "RBRACE" /* RBRACE */ && this.currentToken.type !== "EOF" /* EOF */) {
      const key = this.currentToken.lexeme;
      this.nextToken();
      this.nextToken();
      properties.set(key, this.parseExpression(0 /* LOWEST */));
      this.nextToken();
      if (this.currentToken.type === "COMMA" /* COMMA */) this.nextToken();
    }
    return { kind: "ObjectLiteral", properties };
  }
  parsePrefixExpression() {
    const operator = this.currentToken.lexeme;
    this.nextToken();
    return { kind: "PrefixExpression", operator, right: this.parseExpression(7 /* PREFIX */) };
  }
  parseInfixExpression(left) {
    const operator = this.currentToken.lexeme;
    const precedence = this.currentPrecedence();
    this.nextToken();
    return { kind: "InfixExpression", left, operator, right: this.parseExpression(precedence) };
  }
  parseAssignmentExpression(left) {
    this.nextToken();
    return { kind: "AssignmentExpression", target: left, value: this.parseExpression(0 /* LOWEST */) };
  }
  parseCallExpression(callee) {
    this.nextToken();
    const args = [];
    if (this.currentToken.type !== "RPAREN" /* RPAREN */) {
      args.push(this.parseExpression(0 /* LOWEST */));
      this.nextToken();
      while (this.currentToken.type === "COMMA" /* COMMA */) {
        this.nextToken();
        args.push(this.parseExpression(0 /* LOWEST */));
        this.nextToken();
      }
    }
    return { kind: "CallExpression", callee, args };
  }
  parseMemberExpression(object) {
    this.nextToken();
    return { kind: "MemberExpression", object, property: { kind: "Identifier", value: this.currentToken.lexeme } };
  }
  parseIndexExpression(object) {
    this.nextToken();
    const index = this.parseExpression(0 /* LOWEST */);
    this.expectPeek("RBRACKET" /* RBRACKET */);
    return { kind: "IndexExpression", object, index };
  }
  parseRangeExpression(start) {
    this.nextToken();
    return { kind: "RangeExpression", start, end: this.parseExpression(0 /* LOWEST */) };
  }
  nextToken() {
    this.currentToken = this.peekToken;
    this.peekToken = this.tokens[++this.position] || this.tokens[this.tokens.length - 1];
  }
  expectPeek(type) {
    if (this.peekToken.type === type) {
      this.nextToken();
      return;
    }
    throw new Error(`Expected ${type} but got ${this.peekToken.type} at line ${this.peekToken.line}`);
  }
  expectCurrent(type) {
    if (this.currentToken.type !== type) {
      throw new Error(`Expected ${type} but got ${this.currentToken.type} at line ${this.currentToken.line}`);
    }
  }
  currentPrecedence() {
    return PRECEDENCES[this.currentToken.type] || 0 /* LOWEST */;
  }
  peekPrecedence() {
    return PRECEDENCES[this.peekToken.type] || 0 /* LOWEST */;
  }
  registerPrefix(type, fn) {
    this.prefixParseFns.set(type, fn);
  }
  registerInfix(type, fn) {
    this.infixParseFns.set(type, fn);
  }
};

// src/compiler/bytecode/opcodes.ts
var OpCode = /* @__PURE__ */ ((OpCode2) => {
  OpCode2[OpCode2["PUSH_CONST"] = 0] = "PUSH_CONST";
  OpCode2[OpCode2["PUSH_NULL"] = 1] = "PUSH_NULL";
  OpCode2[OpCode2["PUSH_TRUE"] = 2] = "PUSH_TRUE";
  OpCode2[OpCode2["PUSH_FALSE"] = 3] = "PUSH_FALSE";
  OpCode2[OpCode2["POP"] = 4] = "POP";
  OpCode2[OpCode2["DUP"] = 5] = "DUP";
  OpCode2[OpCode2["LOAD"] = 10] = "LOAD";
  OpCode2[OpCode2["STORE"] = 11] = "STORE";
  OpCode2[OpCode2["LOAD_GLOBAL"] = 12] = "LOAD_GLOBAL";
  OpCode2[OpCode2["STORE_GLOBAL"] = 13] = "STORE_GLOBAL";
  OpCode2[OpCode2["DEFINE_GLOBAL"] = 14] = "DEFINE_GLOBAL";
  OpCode2[OpCode2["ADD"] = 20] = "ADD";
  OpCode2[OpCode2["SUB"] = 21] = "SUB";
  OpCode2[OpCode2["MUL"] = 22] = "MUL";
  OpCode2[OpCode2["DIV"] = 23] = "DIV";
  OpCode2[OpCode2["MOD"] = 24] = "MOD";
  OpCode2[OpCode2["NEG"] = 25] = "NEG";
  OpCode2[OpCode2["EQ"] = 30] = "EQ";
  OpCode2[OpCode2["NEQ"] = 31] = "NEQ";
  OpCode2[OpCode2["GT"] = 32] = "GT";
  OpCode2[OpCode2["LT"] = 33] = "LT";
  OpCode2[OpCode2["GTE"] = 34] = "GTE";
  OpCode2[OpCode2["LTE"] = 35] = "LTE";
  OpCode2[OpCode2["AND"] = 40] = "AND";
  OpCode2[OpCode2["OR"] = 41] = "OR";
  OpCode2[OpCode2["NOT"] = 42] = "NOT";
  OpCode2[OpCode2["JUMP"] = 50] = "JUMP";
  OpCode2[OpCode2["JUMP_IF_FALSE"] = 51] = "JUMP_IF_FALSE";
  OpCode2[OpCode2["JUMP_IF_TRUE"] = 52] = "JUMP_IF_TRUE";
  OpCode2[OpCode2["CALL"] = 60] = "CALL";
  OpCode2[OpCode2["CALL_BUILTIN"] = 61] = "CALL_BUILTIN";
  OpCode2[OpCode2["RETURN"] = 62] = "RETURN";
  OpCode2[OpCode2["MAKE_FUNCTION"] = 63] = "MAKE_FUNCTION";
  OpCode2[OpCode2["MAKE_LIST"] = 70] = "MAKE_LIST";
  OpCode2[OpCode2["MAKE_OBJECT"] = 71] = "MAKE_OBJECT";
  OpCode2[OpCode2["INDEX_GET"] = 72] = "INDEX_GET";
  OpCode2[OpCode2["INDEX_SET"] = 73] = "INDEX_SET";
  OpCode2[OpCode2["MEMBER_GET"] = 74] = "MEMBER_GET";
  OpCode2[OpCode2["HALT"] = 99] = "HALT";
  return OpCode2;
})(OpCode || {});
function opcodeName(op) {
  const entry = Object.entries(OpCode).find(([, v]) => v === op);
  return entry ? entry[0] : `UNKNOWN(${op})`;
}
function isCompiledFunction(value) {
  return typeof value === "object" && value !== null && "params" in value && "body" in value && "name" in value;
}

// src/compiler/bytecode/compiler.ts
var BytecodeCompiler = class {
  chunk = { instructions: [], constants: [], names: [] };
  /** Names that are local to the current function body (parameters + let declarations) */
  locals = /* @__PURE__ */ new Set();
  /** Nesting depth of function bodies (0 = top-level) */
  functionDepth = 0;
  /**
   * Main entry point: compile an entire program AST to bytecode.
   */
  compile(program) {
    this.chunk = { instructions: [], constants: [], names: [] };
    const len = program.body.length;
    for (let i = 0; i < len; i++) {
      const isLast = i === len - 1;
      this.compileStatement(program.body[i], isLast);
    }
    this.emit(99 /* HALT */, void 0, 0);
    return this.chunk;
  }
  /**
   * Compile a function body into a separate BytecodeChunk.
   * Used by MAKE_FUNCTION to create CompiledFunction entries in the constant pool.
   */
  compileFunctionBody(params, body) {
    const savedChunk = this.chunk;
    const savedLocals = this.locals;
    this.chunk = { instructions: [], constants: [], names: [] };
    this.locals = new Set(params);
    this.functionDepth++;
    for (const param of params) {
      this.addName(param);
    }
    for (const stmt of body) {
      this.compileStatement(stmt, true);
    }
    this.emit(1 /* PUSH_NULL */);
    this.emit(62 /* RETURN */);
    this.functionDepth--;
    const funcChunk = this.chunk;
    this.chunk = savedChunk;
    this.locals = savedLocals;
    return funcChunk;
  }
  // ─── Internal helpers ──────────────────────────────────────────
  addConstant(value) {
    const idx = this.chunk.constants.indexOf(value);
    if (idx !== -1) return idx;
    this.chunk.constants.push(value);
    return this.chunk.constants.length - 1;
  }
  addName(name) {
    const idx = this.chunk.names.indexOf(name);
    if (idx !== -1) return idx;
    this.chunk.names.push(name);
    return this.chunk.names.length - 1;
  }
  emit(opcode, operand, line) {
    const idx = this.chunk.instructions.length;
    this.chunk.instructions.push({ opcode, operand, line: line ?? 0 });
    return idx;
  }
  /**
   * Emit a JUMP placeholder and return its index for later patching.
   */
  emitJump(opcode, line) {
    return this.emit(opcode, -1, line);
  }
  /**
   * Patch a previously emitted jump instruction to point to the current position.
   */
  patchJump(jumpIndex) {
    this.chunk.instructions[jumpIndex].operand = this.chunk.instructions.length;
  }
  /**
   * Get the line number from an AST node if available.
   * For now we use 0 as default; AST nodes don't carry line info yet.
   */
  getLine(_node) {
    return 0;
  }
  // ─── Statement compilation ────────────────────────────────────
  compileStatement(stmt, isLast = false) {
    const line = this.getLine(stmt);
    switch (stmt.kind) {
      case "LetStatement":
        this.compileLetStatement(stmt, line);
        break;
      case "ExpressionStatement":
        this.compileExpression(stmt.expression, line);
        if (!isLast) {
          this.emit(4 /* POP */, void 0, line);
        }
        break;
      case "FunctionDeclaration":
        this.compileFunctionDeclaration(stmt, line);
        break;
      case "ReturnStatement":
        this.compileReturnStatement(stmt, line);
        break;
      case "IfStatement":
        this.compileIfStatement(stmt, line);
        break;
      case "WhileStatement":
        this.compileWhileStatement(stmt, line);
        break;
      case "ForStatement":
        this.compileForStatement(stmt, line);
        break;
      case "BlockStatement":
        this.compileBlock(stmt.body, line);
        break;
      case "ClassDeclaration":
        this.compileClassDeclaration(stmt, line);
        break;
      case "ImportStatement":
        break;
      case "ExportStatement":
        this.compileStatement(stmt.declaration);
        break;
    }
  }
  compileBlock(statements, line) {
    for (const stmt of statements) {
      this.compileStatement(stmt);
    }
  }
  compileLetStatement(stmt, line) {
    this.compileExpression(stmt.value, line);
    const nameIdx = this.addName(stmt.name.value);
    if (this.functionDepth > 0) {
      this.locals.add(stmt.name.value);
      this.emit(11 /* STORE */, nameIdx, line);
    } else {
      this.emit(14 /* DEFINE_GLOBAL */, nameIdx, line);
    }
  }
  compileFunctionDeclaration(stmt, line) {
    const bodyChunk = this.compileFunctionBody(
      stmt.params.map((p) => p.value),
      stmt.body
    );
    const funcInfo = {
      name: stmt.name.value,
      params: stmt.params.map((p) => p.value),
      body: bodyChunk
    };
    const constIdx = this.addConstant(funcInfo);
    this.emit(63 /* MAKE_FUNCTION */, constIdx, line);
    const nameIdx = this.addName(stmt.name.value);
    this.emit(14 /* DEFINE_GLOBAL */, nameIdx, line);
  }
  compileReturnStatement(stmt, line) {
    if (stmt.value) {
      this.compileExpression(stmt.value, line);
    } else {
      this.emit(1 /* PUSH_NULL */, void 0, line);
    }
    this.emit(62 /* RETURN */, void 0, line);
  }
  compileIfStatement(stmt, line) {
    this.compileExpression(stmt.condition, line);
    const jumpToElse = this.emitJump(51 /* JUMP_IF_FALSE */, line);
    this.compileBlock(stmt.consequence, line);
    const jumpToEnd = this.emitJump(50 /* JUMP */, line);
    this.patchJump(jumpToElse);
    if (stmt.alternative) {
      this.compileBlock(stmt.alternative, line);
    }
    this.patchJump(jumpToEnd);
  }
  compileWhileStatement(stmt, line) {
    const loopStart = this.chunk.instructions.length;
    this.compileExpression(stmt.condition, line);
    const jumpOut = this.emitJump(51 /* JUMP_IF_FALSE */, line);
    this.compileBlock(stmt.body, line);
    this.emit(50 /* JUMP */, loopStart, line);
    this.patchJump(jumpOut);
  }
  compileForStatement(stmt, line) {
    if (stmt.iterable.kind === "RangeExpression") {
      const range = stmt.iterable;
      const varNameIdx2 = this.addName(stmt.variable.value);
      this.compileExpression(range.start, line);
      this.emit(14 /* DEFINE_GLOBAL */, varNameIdx2, line);
      const endName = `_end_${stmt.variable.value}`;
      const endNameIdx = this.addName(endName);
      this.compileExpression(range.end, line);
      this.emit(14 /* DEFINE_GLOBAL */, endNameIdx, line);
      const loopStart2 = this.chunk.instructions.length;
      this.emit(12 /* LOAD_GLOBAL */, varNameIdx2, line);
      this.emit(12 /* LOAD_GLOBAL */, endNameIdx, line);
      this.emit(35 /* LTE */, void 0, line);
      const jumpOut2 = this.emitJump(51 /* JUMP_IF_FALSE */, line);
      this.compileBlock(stmt.body, line);
      this.emit(12 /* LOAD_GLOBAL */, varNameIdx2, line);
      this.emit(0 /* PUSH_CONST */, this.addConstant(1), line);
      this.emit(20 /* ADD */, void 0, line);
      this.emit(13 /* STORE_GLOBAL */, varNameIdx2, line);
      this.emit(4 /* POP */, void 0, line);
      this.emit(50 /* JUMP */, loopStart2, line);
      this.patchJump(jumpOut2);
      return;
    }
    this.compileExpression(stmt.iterable, line);
    const listTempName = `_list_${stmt.variable.value}`;
    const listTempIdx = this.addName(listTempName);
    this.emit(14 /* DEFINE_GLOBAL */, listTempIdx, line);
    const idxTempName = `_idx_${stmt.variable.value}`;
    const idxTempIdx = this.addName(idxTempName);
    this.emit(0 /* PUSH_CONST */, this.addConstant(0), line);
    this.emit(14 /* DEFINE_GLOBAL */, idxTempIdx, line);
    const lenTempName = `_len_${stmt.variable.value}`;
    const lenTempIdx = this.addName(lenTempName);
    this.emit(12 /* LOAD_GLOBAL */, listTempIdx, line);
    this.emit(0 /* PUSH_CONST */, this.addConstant("length"), line);
    this.emit(74 /* MEMBER_GET */, void 0, line);
    this.emit(14 /* DEFINE_GLOBAL */, lenTempIdx, line);
    const loopStart = this.chunk.instructions.length;
    this.emit(12 /* LOAD_GLOBAL */, idxTempIdx, line);
    this.emit(12 /* LOAD_GLOBAL */, lenTempIdx, line);
    this.emit(33 /* LT */, void 0, line);
    const jumpOut = this.emitJump(51 /* JUMP_IF_FALSE */, line);
    const varNameIdx = this.addName(stmt.variable.value);
    this.emit(12 /* LOAD_GLOBAL */, listTempIdx, line);
    this.emit(12 /* LOAD_GLOBAL */, idxTempIdx, line);
    this.emit(72 /* INDEX_GET */, void 0, line);
    this.emit(14 /* DEFINE_GLOBAL */, varNameIdx, line);
    this.compileBlock(stmt.body, line);
    this.emit(12 /* LOAD_GLOBAL */, idxTempIdx, line);
    this.emit(0 /* PUSH_CONST */, this.addConstant(1), line);
    this.emit(20 /* ADD */, void 0, line);
    this.emit(13 /* STORE_GLOBAL */, idxTempIdx, line);
    this.emit(4 /* POP */, void 0, line);
    this.emit(50 /* JUMP */, loopStart, line);
    this.patchJump(jumpOut);
  }
  compileClassDeclaration(stmt, line) {
    const className = stmt.name.value;
    const propNames = stmt.properties.map((p) => p.name.value);
    const methods = stmt.methods.map((m) => ({
      name: m.name.value,
      params: m.params.map((p) => p.value),
      body: this.compileFunctionBody(
        m.params.map((p) => p.value),
        m.body
      )
    }));
    const classInfo = {
      kind: "VmClassInfo",
      className,
      propNames,
      methods
    };
    const constIdx = this.addConstant(classInfo);
    this.emit(0 /* PUSH_CONST */, constIdx, line);
    const nameIdx = this.addName(className);
    this.emit(14 /* DEFINE_GLOBAL */, nameIdx, line);
  }
  // ─── Expression compilation ───────────────────────────────────
  compileExpression(expr, line) {
    const l = line ?? this.getLine(expr);
    switch (expr.kind) {
      case "Identifier":
        this.compileIdentifier(expr, l);
        break;
      case "NumberLiteral":
        this.compileNumberLiteral(expr, l);
        break;
      case "StringLiteral":
        this.compileStringLiteral(expr, l);
        break;
      case "BooleanLiteral":
        this.compileBooleanLiteral(expr, l);
        break;
      case "NullLiteral":
        this.emit(1 /* PUSH_NULL */, void 0, l);
        break;
      case "ListLiteral":
        this.compileListLiteral(expr, l);
        break;
      case "ObjectLiteral":
        this.compileObjectLiteral(expr, l);
        break;
      case "InfixExpression":
        this.compileInfixExpression(expr, l);
        break;
      case "PrefixExpression":
        this.compilePrefixExpression(expr, l);
        break;
      case "CallExpression":
        this.compileCallExpression(expr, l);
        break;
      case "MemberExpression":
        this.compileMemberExpression(expr, l);
        break;
      case "IndexExpression":
        this.compileIndexExpression(expr, l);
        break;
      case "AssignmentExpression":
        this.compileAssignmentExpression(expr, l);
        break;
      case "FunctionExpression":
        this.compileFunctionExpression(expr, l);
        break;
      case "NewExpression":
        this.compileNewExpression(expr, l);
        break;
      case "ThisExpression":
        this.compileThisExpression(l);
        break;
      case "RangeExpression":
        this.compileExpression(expr.start, l);
        this.compileExpression(expr.end, l);
        break;
    }
  }
  compileIdentifier(expr, line) {
    const nameIdx = this.addName(expr.value);
    if (this.locals.has(expr.value)) {
      this.emit(10 /* LOAD */, nameIdx, line);
    } else {
      this.emit(12 /* LOAD_GLOBAL */, nameIdx, line);
    }
  }
  compileNumberLiteral(expr, line) {
    const constIdx = this.addConstant(expr.value);
    this.emit(0 /* PUSH_CONST */, constIdx, line);
  }
  compileStringLiteral(expr, line) {
    const constIdx = this.addConstant(expr.value);
    this.emit(0 /* PUSH_CONST */, constIdx, line);
  }
  compileBooleanLiteral(expr, line) {
    if (expr.value) {
      this.emit(2 /* PUSH_TRUE */, void 0, line);
    } else {
      this.emit(3 /* PUSH_FALSE */, void 0, line);
    }
  }
  compileListLiteral(expr, line) {
    for (const elem of expr.elements) {
      this.compileExpression(elem, line);
    }
    this.emit(70 /* MAKE_LIST */, expr.elements.length, line);
  }
  compileObjectLiteral(expr, line) {
    const entries = Array.from(expr.properties.entries());
    for (const [key, value] of entries) {
      this.emit(0 /* PUSH_CONST */, this.addConstant(key), line);
      this.compileExpression(value, line);
    }
    this.emit(71 /* MAKE_OBJECT */, entries.length, line);
  }
  compileInfixExpression(expr, line) {
    this.compileExpression(expr.left, line);
    this.compileExpression(expr.right, line);
    const opMap = {
      "+": 20 /* ADD */,
      "-": 21 /* SUB */,
      "*": 22 /* MUL */,
      "/": 23 /* DIV */,
      "%": 24 /* MOD */,
      "==": 30 /* EQ */,
      "!=": 31 /* NEQ */,
      ">": 32 /* GT */,
      "<": 33 /* LT */,
      ">=": 34 /* GTE */,
      "<=": 35 /* LTE */,
      "&&": 40 /* AND */,
      "||": 41 /* OR */
    };
    const opcode = opMap[expr.operator];
    if (opcode !== void 0) {
      this.emit(opcode, void 0, line);
    } else {
      throw new Error(`Unknown infix operator: ${expr.operator}`);
    }
  }
  compilePrefixExpression(expr, line) {
    this.compileExpression(expr.right, line);
    switch (expr.operator) {
      case "-":
        this.emit(25 /* NEG */, void 0, line);
        break;
      case "!":
        this.emit(42 /* NOT */, void 0, line);
        break;
      default:
        throw new Error(`Unknown prefix operator: ${expr.operator}`);
    }
  }
  compileCallExpression(expr, line) {
    if (expr.callee.kind === "MemberExpression") {
      const memberExpr = expr.callee;
      this.compileExpression(memberExpr.object, line);
      this.emit(0 /* PUSH_CONST */, this.addConstant(memberExpr.property.value), line);
      this.emit(74 /* MEMBER_GET */, void 0, line);
      for (const arg of expr.args) {
        this.compileExpression(arg, line);
      }
      this.emit(60 /* CALL */, expr.args.length, line);
    } else {
      this.compileExpression(expr.callee, line);
      for (const arg of expr.args) {
        this.compileExpression(arg, line);
      }
      this.emit(60 /* CALL */, expr.args.length, line);
    }
  }
  compileMemberExpression(expr, line) {
    this.compileExpression(expr.object, line);
    this.emit(0 /* PUSH_CONST */, this.addConstant(expr.property.value), line);
    this.emit(74 /* MEMBER_GET */, void 0, line);
  }
  compileIndexExpression(expr, line) {
    this.compileExpression(expr.object, line);
    this.compileExpression(expr.index, line);
    this.emit(72 /* INDEX_GET */, void 0, line);
  }
  compileAssignmentExpression(expr, line) {
    this.compileExpression(expr.value, line);
    if (expr.target.kind === "Identifier") {
      const nameIdx = this.addName(expr.target.value);
      if (this.locals.has(expr.target.value)) {
        this.emit(11 /* STORE */, nameIdx, line);
      } else {
        this.emit(13 /* STORE_GLOBAL */, nameIdx, line);
      }
    } else if (expr.target.kind === "MemberExpression") {
      this.compileExpression(expr.target.object, line);
      this.emit(0 /* PUSH_CONST */, this.addConstant(expr.target.property.value), line);
      throw new Error("Member assignment not yet supported in bytecode compiler");
    } else {
      throw new Error(`Invalid assignment target: ${expr.target.kind}`);
    }
  }
  compileFunctionExpression(expr, line) {
    const bodyChunk = this.compileFunctionBody(
      expr.params.map((p) => p.value),
      expr.body
    );
    const funcInfo = {
      name: "<fn>",
      params: expr.params.map((p) => p.value),
      body: bodyChunk
    };
    const constIdx = this.addConstant(funcInfo);
    this.emit(63 /* MAKE_FUNCTION */, constIdx, line);
  }
  compileNewExpression(expr, line) {
    for (const arg of expr.args) {
      this.compileExpression(arg, line);
    }
    this.compileExpression(expr.className, line);
    this.emit(60 /* CALL */, expr.args.length, line);
  }
  compileThisExpression(line) {
    const nameIdx = this.addName("this");
    this.emit(10 /* LOAD */, nameIdx, line);
  }
};

// src/cli/commands/compile.ts
function compileFile(filePath, cwd, options) {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) {
    logger.error(`File not found: ${filePath}`);
    process.exit(1);
  }
  try {
    const source = readFileSync(fullPath, "utf-8");
    const program = new Parser(source).parse();
    if (options?.bytecode) {
      const compiler = new BytecodeCompiler();
      const chunk = compiler.compile(program);
      const output = {
        instructions: chunk.instructions.map((inst, i) => ({
          offset: i,
          opcode: opcodeName(inst.opcode),
          opcodeValue: inst.opcode,
          operand: inst.operand,
          line: inst.line
        })),
        constants: chunk.constants.map((c) => {
          if (typeof c === "object" && c !== null && "kind" in c) {
            return { kind: c.kind, summary: JSON.stringify(c).slice(0, 80) };
          }
          return c;
        }),
        names: chunk.names,
        instructionCount: chunk.instructions.length,
        constantCount: chunk.constants.length
      };
      logger.info(`Compiling to bytecode: ${filePath}`);
      console.log(JSON.stringify(output, null, 2));
      logger.success(`Bytecode compilation successful (${chunk.instructions.length} instructions)`);
    } else {
      new Parser(source).parse();
      logger.info(`Compiling: ${filePath}`);
      logger.success("Compilation successful!");
    }
  } catch (err) {
    logger.error(`Compilation failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

// src/cli/commands/run.ts
import { readFileSync as readFileSync3, existsSync as existsSync3 } from "fs";
import { resolve as resolve3, dirname as dirname2 } from "path";

// src/runtime/values.ts
var XNumber = class {
  constructor(value) {
    this.value = value;
  }
  type = "NUMBER" /* NUMBER */;
};
var XString = class {
  constructor(value) {
    this.value = value;
  }
  type = "STRING" /* STRING */;
};
var XBoolean = class {
  constructor(value) {
    this.value = value;
  }
  type = "BOOLEAN" /* BOOLEAN */;
};
var XNull = class {
  type = "NULL" /* NULL */;
  value = null;
};
var XList = class {
  constructor(elements) {
    this.elements = elements;
  }
  type = "LIST" /* LIST */;
};
var XObject = class {
  constructor(properties) {
    this.properties = properties;
  }
  type = "OBJECT" /* OBJECT */;
};
var XFunction = class {
  constructor(name, params, body, closure) {
    this.name = name;
    this.params = params;
    this.body = body;
    this.closure = closure;
  }
  type = "FUNCTION" /* FUNCTION */;
};
var XBuiltinFunction = class {
  constructor(name, fn) {
    this.name = name;
    this.fn = fn;
  }
  type = "BUILTIN_FUNCTION" /* BUILTIN_FUNCTION */;
};
var XClass = class {
  constructor(name, properties, methods) {
    this.name = name;
    this.properties = properties;
    this.methods = methods;
  }
  type = "CLASS" /* CLASS */;
};
var XInstance = class {
  constructor(klass, fields) {
    this.klass = klass;
    this.fields = fields;
  }
  type = "INSTANCE" /* INSTANCE */;
};
function isTruthy(value) {
  if (value instanceof XNull) return false;
  if (value instanceof XBoolean) return value.value;
  if (value instanceof XNumber) return value.value !== 0;
  if (value instanceof XString) return value.value !== "";
  if (value instanceof XList) return value.elements.length > 0;
  if (value instanceof XInstance) return true;
  return true;
}
function valuesEqual(a, b) {
  if (a instanceof XNull && b instanceof XNull) return true;
  if (a instanceof XNumber && b instanceof XNumber) return a.value === b.value;
  if (a instanceof XString && b instanceof XString) return a.value === b.value;
  if (a instanceof XBoolean && b instanceof XBoolean) return a.value === b.value;
  if (a instanceof XInstance && b instanceof XInstance) return a === b;
  return false;
}

// src/runtime/environment.ts
var Environment = class {
  variables = /* @__PURE__ */ new Map();
  parent;
  constructor(parent) {
    this.parent = parent || null;
  }
  define(name, value) {
    this.variables.set(name, value);
  }
  lookup(name) {
    if (this.variables.has(name)) return this.variables.get(name);
    if (this.parent) return this.parent.lookup(name);
    throw new Error(`Undefined variable: '${name}'`);
  }
  assign(name, value) {
    if (this.variables.has(name)) {
      this.variables.set(name, value);
      return;
    }
    if (this.parent) {
      this.parent.assign(name, value);
      return;
    }
    throw new Error(`Cannot assign to undefined variable: '${name}'`);
  }
  has(name) {
    if (this.variables.has(name)) return true;
    if (this.parent) return this.parent.has(name);
    return false;
  }
  /** Returns entries of locally defined variables (does not walk up to parent). */
  getLocalEntries() {
    return this.variables.entries();
  }
};

// src/runtime/builtins/io.ts
function registerIO(env) {
  env.define("print", new XBuiltinFunction("print", (args) => {
    const output = args.map((arg) => {
      switch (arg.type) {
        case "STRING" /* STRING */:
          return arg.value;
        case "NUMBER" /* NUMBER */:
          return String(arg.value);
        case "BOOLEAN" /* BOOLEAN */:
          return String(arg.value);
        case "NULL" /* NULL */:
          return "null";
        default:
          return String(arg.value);
      }
    }).join(" ");
    safeWrite(process.stdout, output + "\n");
    return new XNull();
  }));
}

// src/runtime/builtins/math.ts
function registerMath(env) {
  const mathObj = new XObject(/* @__PURE__ */ new Map());
  mathObj.properties.set("abs", new XBuiltinFunction("abs", (args) => new XNumber(Math.abs(args[0].value))));
  mathObj.properties.set("round", new XBuiltinFunction("round", (args) => new XNumber(Math.round(args[0].value))));
  mathObj.properties.set("ceil", new XBuiltinFunction("ceil", (args) => new XNumber(Math.ceil(args[0].value))));
  mathObj.properties.set("floor", new XBuiltinFunction("floor", (args) => new XNumber(Math.floor(args[0].value))));
  mathObj.properties.set("random", new XBuiltinFunction("random", () => new XNumber(Math.random())));
  mathObj.properties.set("sqrt", new XBuiltinFunction("sqrt", (args) => new XNumber(Math.sqrt(args[0].value))));
  mathObj.properties.set("sin", new XBuiltinFunction("sin", (args) => new XNumber(Math.sin(args[0].value))));
  mathObj.properties.set("cos", new XBuiltinFunction("cos", (args) => new XNumber(Math.cos(args[0].value))));
  mathObj.properties.set("max", new XBuiltinFunction("max", (args) => new XNumber(Math.max(args[0].value, args[1].value))));
  mathObj.properties.set("min", new XBuiltinFunction("min", (args) => new XNumber(Math.min(args[0].value, args[1].value))));
  mathObj.properties.set("pow", new XBuiltinFunction("pow", (args) => new XNumber(Math.pow(args[0].value, args[1].value))));
  env.define("math", mathObj);
}

// src/runtime/builtins/string.ts
function registerString(env) {
  const strObj = new XObject(/* @__PURE__ */ new Map());
  strObj.properties.set("length", new XBuiltinFunction("length", (args) => new XNumber(args[0].value.length)));
  strObj.properties.set("upper", new XBuiltinFunction("upper", (args) => new XString(args[0].value.toUpperCase())));
  strObj.properties.set("lower", new XBuiltinFunction("lower", (args) => new XString(args[0].value.toLowerCase())));
  strObj.properties.set("trim", new XBuiltinFunction("trim", (args) => new XString(args[0].value.trim())));
  strObj.properties.set("split", new XBuiltinFunction("split", (args) => {
    const parts = args[0].value.split(args[1].value);
    return new XList(parts.map((p) => new XString(p)));
  }));
  strObj.properties.set("join", new XBuiltinFunction("join", (args) => {
    const joined = args[0].elements.map((e) => e.value).join(args[1].value);
    return new XString(joined);
  }));
  strObj.properties.set("replace", new XBuiltinFunction(
    "replace",
    (args) => new XString(args[0].value.split(args[1].value).join(args[2].value))
  ));
  strObj.properties.set("contains", new XBuiltinFunction(
    "contains",
    (args) => new XBoolean(args[0].value.includes(args[1].value))
  ));
  env.define("string", strObj);
}

// src/runtime/builtins/list.ts
function registerList(env) {
  const listObj = new XObject(/* @__PURE__ */ new Map());
  listObj.properties.set("length", new XBuiltinFunction("length", (args) => new XNumber(args[0].elements.length)));
  listObj.properties.set("push", new XBuiltinFunction("push", (args) => new XList([...args[0].elements, args[1]])));
  listObj.properties.set("pop", new XBuiltinFunction("pop", (args) => new XList(args[0].elements.slice(0, -1))));
  listObj.properties.set("first", new XBuiltinFunction("first", (args) => args[0].elements[0] || new XList([])));
  listObj.properties.set("last", new XBuiltinFunction("last", (args) => {
    const elems = args[0].elements;
    return elems[elems.length - 1] || new XList([]);
  }));
  listObj.properties.set("sort", new XBuiltinFunction("sort", (args) => {
    const sorted = [...args[0].elements].sort((a, b) => {
      if (a instanceof XNumber && b instanceof XNumber) return a.value - b.value;
      return 0;
    });
    return new XList(sorted);
  }));
  listObj.properties.set("reverse", new XBuiltinFunction("reverse", (args) => new XList([...args[0].elements].reverse())));
  listObj.properties.set("slice", new XBuiltinFunction(
    "slice",
    (args) => new XList(args[0].elements.slice(args[1].value, args[2].value))
  ));
  env.define("list", listObj);
}

// src/runtime/builtins/time.ts
function registerTime(env) {
  const timeObj = new XObject(/* @__PURE__ */ new Map());
  timeObj.properties.set("now", new XBuiltinFunction("now", () => new XNumber(Date.now())));
  timeObj.properties.set("formatDate", new XBuiltinFunction("formatDate", (args) => {
    const date = new Date(args[0].value);
    const pad = (n) => String(n).padStart(2, "0");
    let fmt = args[1].value || "YYYY-MM-DD HH:mm:ss";
    fmt = fmt.replace("YYYY", String(date.getFullYear())).replace("MM", pad(date.getMonth() + 1)).replace("DD", pad(date.getDate())).replace("HH", pad(date.getHours())).replace("mm", pad(date.getMinutes())).replace("ss", pad(date.getSeconds()));
    return new XString(fmt);
  }));
  env.define("time", timeObj);
}

// src/runtime/builtins/json.ts
function toJS(val) {
  switch (val.type) {
    case "NUMBER" /* NUMBER */:
      return val.value;
    case "STRING" /* STRING */:
      return val.value;
    case "BOOLEAN" /* BOOLEAN */:
      return val.value;
    case "NULL" /* NULL */:
      return null;
    case "LIST" /* LIST */:
      return val.elements.map(toJS);
    case "OBJECT" /* OBJECT */: {
      const obj = {};
      val.properties.forEach((v, k) => {
        obj[k] = toJS(v);
      });
      return obj;
    }
    default:
      return null;
  }
}
function fromJS(val) {
  if (val === null || val === void 0) return new XNull();
  if (typeof val === "number") return new XNumber(val);
  if (typeof val === "string") return new XString(val);
  if (typeof val === "boolean") return new XBoolean(val);
  if (Array.isArray(val)) return new XList(val.map(fromJS));
  if (typeof val === "object") {
    const map = /* @__PURE__ */ new Map();
    for (const [k, v] of Object.entries(val)) {
      map.set(k, fromJS(v));
    }
    return new XObject(map);
  }
  return new XNull();
}
function registerJSON(env) {
  const jsonObj = new XObject(/* @__PURE__ */ new Map());
  jsonObj.properties.set("stringify", new XBuiltinFunction("stringify", (args) => new XString(JSON.stringify(toJS(args[0])))));
  jsonObj.properties.set("parse", new XBuiltinFunction("parse", (args) => fromJS(JSON.parse(args[0].value))));
  env.define("json", jsonObj);
}

// src/runtime/builtins/system.ts
function registerSystem(env) {
  const sysObj = new XObject(/* @__PURE__ */ new Map());
  sysObj.properties.set("exit", new XBuiltinFunction("exit", (args) => {
    process.exit(args.length > 0 ? Number(args[0].value) : 0);
    return new XNull();
  }));
  env.define("system", sysObj);
}

// src/runtime/builtins/index.ts
function registerBuiltins(env) {
  registerIO(env);
  registerMath(env);
  registerString(env);
  registerList(env);
  registerTime(env);
  registerJSON(env);
  registerSystem(env);
}

// src/compiler/semantic/analyzer.ts
function typeToString(t) {
  switch (t.kind) {
    case "NumberType":
      return "Number";
    case "StringType":
      return "String";
    case "BooleanType":
      return "Boolean";
    case "NullType":
      return "Null";
    case "AnyType":
      return "Any";
    case "ListType":
      return `List<${typeToString(t.elementType)}>`;
    case "ObjectType":
      return "Object";
    case "FunctionType":
      return `(${t.paramTypes.map(typeToString).join(", ")}) => ${typeToString(t.returnType)}`;
    case "CustomType":
      return t.name;
  }
}

// src/compiler/optimizer/optimizer.ts
var Optimizer = class {
  changes = 0;
  optimize(program) {
    this.changes = 0;
    const body = program.body.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
    return { kind: "Program", body };
  }
  getChanges() {
    return this.changes;
  }
  optimizeStatement(stmt) {
    switch (stmt.kind) {
      case "LetStatement": {
        stmt.value = this.optimizeExpression(stmt.value);
        return stmt;
      }
      case "ExpressionStatement": {
        stmt.expression = this.optimizeExpression(stmt.expression);
        return stmt;
      }
      case "IfStatement": {
        const condition = this.optimizeExpression(stmt.condition);
        if (condition.kind === "BooleanLiteral") {
          this.changes++;
          if (condition.value) {
            const body = stmt.consequence.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
            return { kind: "BlockStatement", body };
          } else if (stmt.alternative) {
            const body = stmt.alternative.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
            return { kind: "BlockStatement", body };
          }
          return null;
        }
        stmt.condition = condition;
        stmt.consequence = stmt.consequence.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
        if (stmt.alternative) {
          stmt.alternative = stmt.alternative.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
        }
        return stmt;
      }
      case "WhileStatement": {
        const condition = this.optimizeExpression(stmt.condition);
        if (condition.kind === "BooleanLiteral" && !condition.value) {
          this.changes++;
          return null;
        }
        stmt.condition = condition;
        stmt.body = stmt.body.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
        return stmt;
      }
      case "FunctionDeclaration": {
        stmt.body = stmt.body.map((s) => this.optimizeStatement(s)).filter((s) => s !== null);
        return stmt;
      }
      case "ReturnStatement": {
        if (stmt.value) {
          stmt.value = this.optimizeExpression(stmt.value);
        }
        return stmt;
      }
      default:
        return stmt;
    }
  }
  optimizeExpression(expr) {
    switch (expr.kind) {
      case "InfixExpression": {
        const left = this.optimizeExpression(expr.left);
        const right = this.optimizeExpression(expr.right);
        if (left.kind === "NumberLiteral" && right.kind === "NumberLiteral") {
          this.changes++;
          const lv = left.value;
          const rv = right.value;
          switch (expr.operator) {
            case "+":
              return { kind: "NumberLiteral", value: lv + rv };
            case "-":
              return { kind: "NumberLiteral", value: lv - rv };
            case "*":
              return { kind: "NumberLiteral", value: lv * rv };
            case "/":
              return { kind: "NumberLiteral", value: lv / rv };
            case "%":
              return { kind: "NumberLiteral", value: lv % rv };
            case ">":
              return { kind: "BooleanLiteral", value: lv > rv };
            case "<":
              return { kind: "BooleanLiteral", value: lv < rv };
            case ">=":
              return { kind: "BooleanLiteral", value: lv >= rv };
            case "<=":
              return { kind: "BooleanLiteral", value: lv <= rv };
            case "==":
              return { kind: "BooleanLiteral", value: lv === rv };
            case "!=":
              return { kind: "BooleanLiteral", value: lv !== rv };
          }
        }
        if (left.kind === "StringLiteral" && right.kind === "StringLiteral" && expr.operator === "+") {
          this.changes++;
          return { kind: "StringLiteral", value: left.value + right.value };
        }
        if (left.kind === "BooleanLiteral" && right.kind === "BooleanLiteral") {
          this.changes++;
          if (expr.operator === "&&") return { kind: "BooleanLiteral", value: left.value && right.value };
          if (expr.operator === "||") return { kind: "BooleanLiteral", value: left.value || right.value };
        }
        if (expr.operator === "&&" && left.kind === "BooleanLiteral" && left.value) {
          this.changes++;
          return right;
        }
        if (expr.operator === "&&" && left.kind === "BooleanLiteral" && !left.value) {
          this.changes++;
          return { kind: "BooleanLiteral", value: false };
        }
        if (expr.operator === "||" && left.kind === "BooleanLiteral" && left.value) {
          this.changes++;
          return { kind: "BooleanLiteral", value: true };
        }
        if (expr.operator === "||" && left.kind === "BooleanLiteral" && !left.value) {
          this.changes++;
          return right;
        }
        expr.left = left;
        expr.right = right;
        return expr;
      }
      case "PrefixExpression": {
        expr.right = this.optimizeExpression(expr.right);
        if (expr.right.kind === "NumberLiteral" && expr.operator === "-") {
          this.changes++;
          return { kind: "NumberLiteral", value: -expr.right.value };
        }
        if (expr.right.kind === "BooleanLiteral" && expr.operator === "!") {
          this.changes++;
          return { kind: "BooleanLiteral", value: !expr.right.value };
        }
        return expr;
      }
      case "CallExpression": {
        expr.args = expr.args.map((a) => this.optimizeExpression(a));
        return expr;
      }
      case "ListLiteral": {
        expr.elements = expr.elements.map((e) => this.optimizeExpression(e));
        return expr;
      }
      case "AssignmentExpression": {
        expr.value = this.optimizeExpression(expr.value);
        return expr;
      }
      default:
        return expr;
    }
  }
};

// src/compiler/bytecode/vm.ts
var VmClass = class {
  constructor(info) {
    this.info = info;
  }
};
function isVmClassInfo(v) {
  return typeof v === "object" && v !== null && v.kind === "VmClassInfo";
}
var VM = class {
  stack = [];
  globals = /* @__PURE__ */ new Map();
  frames = [];
  currentFrame;
  constructor() {
    this.registerBuiltins();
  }
  /**
   * Execute a bytecode chunk and return the final result.
   */
  execute(chunk) {
    this.frames = [{
      chunk,
      ip: 0,
      locals: /* @__PURE__ */ new Map(),
      stackBase: 0
    }];
    this.currentFrame = this.frames[0];
    while (true) {
      const frame = this.currentFrame;
      if (frame.ip >= frame.chunk.instructions.length) {
        if (this.frames.length === 1) {
          return this.asRuntimeValue(this.stack.pop());
        }
        this.frames.pop();
        this.currentFrame = this.frames[this.frames.length - 1];
        this.stack.length = this.currentFrame.stackBase;
        this.stack.push(new XNull());
        continue;
      }
      const inst = frame.chunk.instructions[frame.ip];
      frame.ip++;
      try {
        switch (inst.opcode) {
          // ── Stack ───────────────────────────────────────
          case 0 /* PUSH_CONST */:
            this.stack.push(this.wrapConstant(frame.chunk.constants[inst.operand]));
            break;
          case 1 /* PUSH_NULL */:
            this.stack.push(new XNull());
            break;
          case 2 /* PUSH_TRUE */:
            this.stack.push(new XBoolean(true));
            break;
          case 3 /* PUSH_FALSE */:
            this.stack.push(new XBoolean(false));
            break;
          case 4 /* POP */:
            this.stack.pop();
            break;
          case 5 /* DUP */:
            this.stack.push(this.stack[this.stack.length - 1]);
            break;
          // ── Variables ───────────────────────────────────
          case 12 /* LOAD_GLOBAL */: {
            const name = frame.chunk.names[inst.operand];
            const val = this.globals.get(name);
            if (val === void 0) throw new Error(`Undefined variable: '${name}'`);
            this.stack.push(val);
            break;
          }
          case 13 /* STORE_GLOBAL */: {
            const name = frame.chunk.names[inst.operand];
            this.globals.set(name, this.stack[this.stack.length - 1]);
            break;
          }
          case 14 /* DEFINE_GLOBAL */: {
            const name = frame.chunk.names[inst.operand];
            this.globals.set(name, this.stack.pop());
            break;
          }
          case 10 /* LOAD */: {
            const name = frame.chunk.names[inst.operand];
            const val = frame.locals.get(name);
            if (val === void 0) throw new Error(`Undefined local: '${name}'`);
            this.stack.push(val);
            break;
          }
          case 11 /* STORE */: {
            const name = frame.chunk.names[inst.operand];
            frame.locals.set(name, this.asRuntimeValue(this.stack[this.stack.length - 1]));
            break;
          }
          // ── Arithmetic ──────────────────────────────────
          case 20 /* ADD */: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(this.evalAdd(a, b));
            break;
          }
          case 21 /* SUB */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XNumber(a - b));
            break;
          }
          case 22 /* MUL */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XNumber(a * b));
            break;
          }
          case 23 /* DIV */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XNumber(a / b));
            break;
          }
          case 24 /* MOD */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XNumber(a % b));
            break;
          }
          case 25 /* NEG */: {
            this.stack.push(new XNumber(-this.popNum()));
            break;
          }
          // ── Comparison ──────────────────────────────────
          case 30 /* EQ */: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(valuesEqual(a, b)));
            break;
          }
          case 31 /* NEQ */: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(!valuesEqual(a, b)));
            break;
          }
          case 32 /* GT */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XBoolean(a > b));
            break;
          }
          case 33 /* LT */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XBoolean(a < b));
            break;
          }
          case 34 /* GTE */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XBoolean(a >= b));
            break;
          }
          case 35 /* LTE */: {
            const b = this.popNum();
            const a = this.popNum();
            this.stack.push(new XBoolean(a <= b));
            break;
          }
          // ── Logic ───────────────────────────────────────
          case 40 /* AND */: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(isTruthy(a) && isTruthy(b)));
            break;
          }
          case 41 /* OR */: {
            const b = this.asRuntimeValue(this.stack.pop());
            const a = this.asRuntimeValue(this.stack.pop());
            this.stack.push(new XBoolean(isTruthy(a) || isTruthy(b)));
            break;
          }
          case 42 /* NOT */: {
            this.stack.push(new XBoolean(!isTruthy(this.asRuntimeValue(this.stack.pop()))));
            break;
          }
          // ── Control flow ────────────────────────────────
          case 50 /* JUMP */:
            frame.ip = inst.operand;
            break;
          case 51 /* JUMP_IF_FALSE */:
            if (!isTruthy(this.asRuntimeValue(this.stack.pop()))) {
              frame.ip = inst.operand;
            }
            break;
          case 52 /* JUMP_IF_TRUE */:
            if (isTruthy(this.asRuntimeValue(this.stack.pop()))) {
              frame.ip = inst.operand;
            }
            break;
          // ── Functions ───────────────────────────────────
          case 63 /* MAKE_FUNCTION */:
            this.stack.push(frame.chunk.constants[inst.operand]);
            break;
          case 60 /* CALL */: {
            const argCount = inst.operand;
            this.executeCall(argCount);
            break;
          }
          case 62 /* RETURN */: {
            const retVal = this.asRuntimeValue(this.stack.pop());
            const returningFrame = this.frames.pop();
            if (this.frames.length === 0) return retVal;
            this.currentFrame = this.frames[this.frames.length - 1];
            this.stack.length = returningFrame.stackBase;
            this.stack.push(retVal);
            break;
          }
          // ── Data structures ─────────────────────────────
          case 70 /* MAKE_LIST */: {
            const count = inst.operand;
            const elements = [];
            for (let i = count - 1; i >= 0; i--) {
              elements[i] = this.asRuntimeValue(this.stack.pop());
            }
            this.stack.push(new XList(elements));
            break;
          }
          case 71 /* MAKE_OBJECT */: {
            const count = inst.operand;
            const props = /* @__PURE__ */ new Map();
            for (let i = 0; i < count; i++) {
              const val = this.asRuntimeValue(this.stack.pop());
              const key = this.asRuntimeValue(this.stack.pop());
              props.set(key.value, val);
            }
            this.stack.push(new XObject(props));
            break;
          }
          case 72 /* INDEX_GET */: {
            const idx = this.asRuntimeValue(this.stack.pop());
            const obj = this.asRuntimeValue(this.stack.pop());
            this.stack.push(this.evalIndexGet(obj, idx));
            break;
          }
          case 73 /* INDEX_SET */: {
            const val = this.asRuntimeValue(this.stack.pop());
            const idx = this.asRuntimeValue(this.stack.pop());
            const obj = this.asRuntimeValue(this.stack.pop());
            if (obj instanceof XList && idx instanceof XNumber) {
              obj.elements[idx.value] = val;
            }
            this.stack.push(val);
            break;
          }
          case 74 /* MEMBER_GET */: {
            const prop = this.asRuntimeValue(this.stack.pop());
            const obj = this.asRuntimeValue(this.stack.pop());
            this.stack.push(this.evalMemberGet(obj, prop));
            break;
          }
          // ── Misc ────────────────────────────────────────
          case 99 /* HALT */: {
            const result = this.stack.pop();
            return this.asRuntimeValue(result);
          }
          default:
            throw new Error(`Unknown opcode: ${inst.opcode}`);
        }
      } catch (err) {
        throw new Error(
          `VM error at ip=${frame.ip - 1} op=${inst.opcode}: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }
  // ─── Call execution ────────────────────────────────────────────
  executeCall(argCount) {
    const args = [];
    for (let i = 0; i < argCount; i++) {
      args.unshift(this.asRuntimeValue(this.stack.pop()));
    }
    const calleeRaw = this.stack.pop();
    const callee = this.asRuntimeValue(calleeRaw);
    if (isCompiledFunction(calleeRaw)) {
      const func = calleeRaw;
      this.pushCallFrame(func.body, func.params, args);
      return;
    }
    if (callee instanceof XBuiltinFunction) {
      const env = this.buildEnv();
      this.stack.push(callee.fn(args, env));
      return;
    }
    if (calleeRaw instanceof VmClass) {
      this.instantiateClass(calleeRaw, args);
      return;
    }
    if (callee instanceof XClass) {
      const fields = /* @__PURE__ */ new Map();
      for (const [propName] of callee.properties) {
        fields.set(propName, new XNull());
      }
      this.stack.push(new XInstance(callee, fields));
      return;
    }
    if (isVmClassInfo(calleeRaw)) {
      const vmClass = new VmClass(calleeRaw);
      this.instantiateClass(vmClass, args);
      return;
    }
    throw new Error(`Not callable: ${typeof calleeRaw}`);
  }
  /**
   * Create and push a new call frame for a bytecode function.
   */
  pushCallFrame(body, params, args) {
    const frame = {
      chunk: body,
      ip: 0,
      locals: /* @__PURE__ */ new Map(),
      stackBase: this.stack.length
    };
    for (let i = 0; i < params.length; i++) {
      frame.locals.set(params[i], args[i] || new XNull());
    }
    this.frames.push(frame);
    this.currentFrame = frame;
  }
  /**
   * Instantiate a VmClass: create fields and call init method.
   */
  instantiateClass(vmClass, args) {
    const info = vmClass.info;
    const propMap = /* @__PURE__ */ new Map();
    for (const pn of info.propNames) {
      propMap.set(pn, null);
    }
    const methodMap = /* @__PURE__ */ new Map();
    for (const m of info.methods) {
      const xfn = new XFunction(m.name, m.params, [], new Environment());
      xfn._vmMethod = m;
      methodMap.set(m.name, xfn);
    }
    const klass = new XClass(info.className, propMap, methodMap);
    const fields = /* @__PURE__ */ new Map();
    for (const pn of info.propNames) {
      fields.set(pn, new XNull());
    }
    const instance = new XInstance(klass, fields);
    const initMethod = info.methods.find((m) => m.name === "init");
    if (initMethod) {
      this.stack.push(instance);
      const initArgs = [instance, ...args];
      const frame = {
        chunk: initMethod.body,
        ip: 0,
        locals: /* @__PURE__ */ new Map(),
        stackBase: this.stack.length
      };
      for (let i = 0; i < initMethod.params.length; i++) {
        frame.locals.set(initMethod.params[i], initArgs[i] || new XNull());
      }
      this.frames.push(frame);
      this.currentFrame = frame;
    } else {
      this.stack.push(instance);
    }
  }
  // ─── Helpers ──────────────────────────────────────────────────
  popNum() {
    const v = this.asRuntimeValue(this.stack.pop());
    if (v instanceof XNumber) return v.value;
    if (v instanceof XBoolean) return v.value ? 1 : 0;
    if (v instanceof XNull) return 0;
    return Number(v.value) || 0;
  }
  asRuntimeValue(v) {
    if (v === null || v === void 0) return new XNull();
    if (v instanceof XNumber || v instanceof XString || v instanceof XBoolean || v instanceof XNull || v instanceof XList || v instanceof XObject || v instanceof XFunction || v instanceof XBuiltinFunction || v instanceof XClass || v instanceof XInstance || v instanceof VmClass) {
      return v instanceof VmClass ? new XNull() : v;
    }
    if (typeof v === "number") return new XNumber(v);
    if (typeof v === "string") return new XString(v);
    if (typeof v === "boolean") return new XBoolean(v);
    return new XNull();
  }
  /**
   * Wrap a constant pool value into a RuntimeValue.
   * CompiledFunction and VmClassInfo objects pass through without wrapping.
   */
  wrapConstant(c) {
    if (c === null) return new XNull();
    if (typeof c === "number") return new XNumber(c);
    if (typeof c === "string") return new XString(c);
    if (typeof c === "boolean") return new XBoolean(c);
    return c;
  }
  evalAdd(a, b) {
    if (a instanceof XString || b instanceof XString) {
      const aStr = a instanceof XString ? a.value : String(a.value ?? "");
      const bStr = b instanceof XString ? b.value : String(b.value ?? "");
      return new XString(aStr + bStr);
    }
    const aNum = a instanceof XNumber ? a.value : 0;
    const bNum = b instanceof XNumber ? b.value : 0;
    return new XNumber(aNum + bNum);
  }
  evalIndexGet(obj, idx) {
    if (obj instanceof XList && idx instanceof XNumber) {
      return obj.elements[idx.value] || new XNull();
    }
    if (obj instanceof XString && idx instanceof XNumber) {
      return new XString(obj.value[idx.value] || "");
    }
    return new XNull();
  }
  evalMemberGet(obj, prop) {
    const propName = prop instanceof XString ? prop.value : String(prop.value ?? "");
    if (obj instanceof XInstance) {
      if (obj.fields.has(propName)) return obj.fields.get(propName);
      if (obj.klass.methods.has(propName)) return obj.klass.methods.get(propName);
      return new XNull();
    }
    if (obj instanceof XObject) {
      return obj.properties.get(propName) || new XNull();
    }
    if (obj instanceof XList && propName === "length") {
      return new XNumber(obj.elements.length);
    }
    return new XNull();
  }
  /**
   * Build an Environment from the VM's globals for builtin calls.
   */
  buildEnv() {
    const env = new Environment();
    for (const [key, val] of this.globals) {
      env.define(key, val);
    }
    return env;
  }
  registerBuiltins() {
    const env = new Environment();
    registerBuiltins(env);
    for (const [name, value] of env.getLocalEntries()) {
      this.globals.set(name, value);
    }
  }
};

// src/compiler/codegen/interpreter.ts
var Interpreter = class {
  globalEnv;
  env;
  parser;
  program;
  moduleMode;
  currentFile;
  moduleSystem;
  exportedSymbols = /* @__PURE__ */ new Set();
  useVM;
  constructor(source, options) {
    this.moduleMode = options?.moduleMode ?? false;
    this.currentFile = options?.currentFile ?? null;
    this.moduleSystem = options?.moduleSystem ?? null;
    this.useVM = options?.vm ?? false;
    this.parser = new Parser(source);
    this.program = this.parser.parse();
    if (options?.optimize !== false) {
      const optimizer = new Optimizer();
      this.program = optimizer.optimize(this.program);
    }
    this.globalEnv = new Environment();
    this.env = this.globalEnv;
    registerBuiltins(this.globalEnv);
  }
  interpret() {
    if (this.useVM) {
      const compiler = new BytecodeCompiler();
      const chunk = compiler.compile(this.program);
      const vm = new VM();
      return vm.execute(chunk);
    }
    let result = new XNull();
    for (const stmt of this.program.body) {
      result = this.evalStatement(stmt);
    }
    return result;
  }
  interpretExpression() {
    if (this.program.body.length === 0) return new XNull();
    const stmt = this.program.body[0];
    if (stmt.kind === "LetStatement") return this.evalExpression(stmt.value);
    if (stmt.kind === "ExpressionStatement") return this.evalExpression(stmt.expression);
    return this.evalStatement(stmt);
  }
  evalStatement(stmt) {
    switch (stmt.kind) {
      case "LetStatement": {
        const value = this.evalExpression(stmt.value);
        if (stmt.typeAnnotation) {
          this.validateType(value, stmt.typeAnnotation, stmt.name.value);
        }
        this.env.define(stmt.name.value, value);
        return value;
      }
      case "ExpressionStatement":
        return this.evalExpression(stmt.expression);
      case "BlockStatement":
        return this.evalBlock(stmt.body);
      case "FunctionDeclaration": {
        const fn = new XFunction(stmt.name.value, stmt.params.map((p) => p.value), stmt.body, this.env);
        this.env.define(stmt.name.value, fn);
        return fn;
      }
      case "ReturnStatement":
        return stmt.value ? this.evalExpression(stmt.value) : new XNull();
      case "IfStatement": {
        if (isTruthy(this.evalExpression(stmt.condition))) {
          return this.evalBlock(stmt.consequence);
        } else if (stmt.alternative) {
          return this.evalBlock(stmt.alternative);
        }
        return new XNull();
      }
      case "WhileStatement": {
        let result = new XNull();
        while (isTruthy(this.evalExpression(stmt.condition))) {
          result = this.evalBlock(stmt.body);
        }
        return result;
      }
      case "ForStatement": {
        const iterable = this.evalExpression(stmt.iterable);
        let result = new XNull();
        if (iterable instanceof XList) {
          for (const elem of iterable.elements) {
            const loopEnv = new Environment(this.env);
            const prev = this.env;
            this.env = loopEnv;
            this.env.define(stmt.variable.value, elem);
            result = this.evalBlock(stmt.body);
            this.env = prev;
          }
        } else if (stmt.iterable.kind === "RangeExpression") {
          const range = stmt.iterable;
          const start = this.evalExpression(range.start).value;
          const end = this.evalExpression(range.end).value;
          for (let i = start; i <= end; i++) {
            const loopEnv = new Environment(this.env);
            const prev = this.env;
            this.env = loopEnv;
            this.env.define(stmt.variable.value, new XNumber(i));
            result = this.evalBlock(stmt.body);
            this.env = prev;
          }
        }
        return result;
      }
      case "ClassDeclaration": {
        const propMap = /* @__PURE__ */ new Map();
        for (const prop of stmt.properties) {
          propMap.set(prop.name.value, prop.typeAnnotation || null);
        }
        const methodMap = /* @__PURE__ */ new Map();
        for (const method of stmt.methods) {
          const fn = new XFunction(
            method.name.value,
            method.params.map((p) => p.value),
            method.body,
            this.env
          );
          methodMap.set(method.name.value, fn);
        }
        const klass = new XClass(stmt.name.value, propMap, methodMap);
        this.env.define(stmt.name.value, klass);
        return klass;
      }
      case "ImportStatement": {
        if (!this.moduleSystem) {
          throw new Error("Module system not available for import statement");
        }
        const modulePath = this.moduleSystem.resolvePath(stmt.source, this.currentFile || "");
        const moduleEnv = this.moduleSystem.loadModule(stmt.source, this.currentFile || "");
        if (stmt.symbols === null) {
          for (const [name, value] of moduleEnv.getLocalEntries()) {
            this.env.define(name, value);
          }
        } else {
          for (const sym of stmt.symbols) {
            try {
              const value = moduleEnv.lookup(sym.value);
              this.env.define(sym.value, value);
            } catch {
              throw new Error(`Imported symbol '${sym.value}' not found in module '${stmt.source}'`);
            }
          }
        }
        void modulePath;
        return new XNull();
      }
      case "ExportStatement": {
        const result = this.evalStatement(stmt.declaration);
        if (stmt.declaration.kind === "LetStatement") {
          this.exportedSymbols.add(stmt.declaration.name.value);
        } else if (stmt.declaration.kind === "FunctionDeclaration") {
          this.exportedSymbols.add(stmt.declaration.name.value);
        } else if (stmt.declaration.kind === "ClassDeclaration") {
          this.exportedSymbols.add(stmt.declaration.name.value);
        }
        return result;
      }
      default:
        return new XNull();
    }
  }
  evalBlock(stmts) {
    const blockEnv = new Environment(this.env);
    const prevEnv = this.env;
    this.env = blockEnv;
    let result = new XNull();
    for (const stmt of stmts) {
      result = this.evalStatement(stmt);
    }
    this.env = prevEnv;
    return result;
  }
  /**
   * Map a RuntimeValue to its corresponding XType at runtime.
   */
  runtimeTypeOf(value) {
    if (value instanceof XNumber) return "Number";
    if (value instanceof XString) return "String";
    if (value instanceof XBoolean) return "Boolean";
    if (value instanceof XNull) return "Null";
    if (value instanceof XList) return "List";
    if (value instanceof XObject) return "Object";
    if (value instanceof XInstance) return value.klass.name;
    if (value instanceof XClass) return "Class";
    if (value instanceof XFunction || value instanceof XBuiltinFunction) return "Function";
    return "Any";
  }
  /**
   * Validate that a runtime value matches the declared type annotation.
   * Throws a descriptive error if there is a type mismatch.
   */
  validateType(value, typeAnnotation, varName) {
    const actualTypeName = this.runtimeTypeOf(value);
    if (value instanceof XNull) return;
    const isCompatible = (expected, actual) => {
      if (expected.kind === "AnyType") return true;
      switch (expected.kind) {
        case "NumberType":
          return actual === "Number";
        case "StringType":
          return actual === "String";
        case "BooleanType":
          return actual === "Boolean";
        case "NullType":
          return actual === "Null";
        case "ListType":
          return actual === "List";
        case "ObjectType":
          return actual === "Object";
        case "FunctionType":
          return actual === "Function";
        case "CustomType":
          return actual === expected.name || actual === "Object";
      }
    };
    if (!isCompatible(typeAnnotation, actualTypeName)) {
      throw new Error(
        `Runtime type error: variable '${varName}' declared as ${typeToString(typeAnnotation)}, but assigned value is of type ${actualTypeName}`
      );
    }
  }
  evalExpression(expr) {
    switch (expr.kind) {
      case "Identifier":
        return this.env.lookup(expr.value);
      case "NumberLiteral":
        return new XNumber(expr.value);
      case "StringLiteral":
        return new XString(expr.value);
      case "BooleanLiteral":
        return new XBoolean(expr.value);
      case "NullLiteral":
        return new XNull();
      case "ListLiteral":
        return new XList(expr.elements.map((e) => this.evalExpression(e)));
      case "ObjectLiteral": {
        const props = /* @__PURE__ */ new Map();
        expr.properties.forEach((v, k) => props.set(k, this.evalExpression(v)));
        return new XObject(props);
      }
      case "InfixExpression":
        return this.evalInfix(expr);
      case "PrefixExpression":
        return this.evalPrefix(expr);
      case "CallExpression":
        return this.evalCall(expr);
      case "MemberExpression": {
        const obj = this.evalExpression(expr.object);
        if (obj instanceof XInstance) {
          if (obj.fields.has(expr.property.value)) {
            return obj.fields.get(expr.property.value);
          }
          if (obj.klass.methods.has(expr.property.value)) {
            return obj.klass.methods.get(expr.property.value);
          }
          return new XNull();
        }
        if (obj instanceof XObject) return obj.properties.get(expr.property.value) || new XNull();
        throw new Error(`Cannot access property of ${obj.type}`);
      }
      case "IndexExpression": {
        const obj = this.evalExpression(expr.object);
        const idx = this.evalExpression(expr.index);
        if (obj instanceof XList && idx instanceof XNumber) {
          return obj.elements[idx.value] || new XNull();
        }
        if (obj instanceof XString && idx instanceof XNumber) {
          return new XString(obj.value[idx.value]);
        }
        return new XNull();
      }
      case "AssignmentExpression": {
        const value = this.evalExpression(expr.value);
        if (expr.target.kind === "Identifier") {
          this.env.assign(expr.target.value, value);
        } else if (expr.target.kind === "MemberExpression") {
          const obj = this.evalExpression(expr.target.object);
          if (obj instanceof XInstance) {
            obj.fields.set(expr.target.property.value, value);
          } else if (obj instanceof XObject) {
            obj.properties.set(expr.target.property.value, value);
          } else {
            throw new Error(`Cannot assign property of ${obj.type}`);
          }
        } else {
          throw new Error(`Invalid assignment target: ${expr.target.kind}`);
        }
        return value;
      }
      case "FunctionExpression": {
        return new XFunction("<fn>", expr.params.map((p) => p.value), expr.body, this.env);
      }
      case "NewExpression": {
        const klass = this.env.lookup(expr.className.value);
        if (!(klass instanceof XClass)) {
          throw new Error(`'${expr.className.value}' is not a class`);
        }
        const fields = /* @__PURE__ */ new Map();
        for (const [propName] of klass.properties) {
          fields.set(propName, new XNull());
        }
        const instance = new XInstance(klass, fields);
        const initMethod = klass.methods.get("init");
        if (initMethod) {
          const args = expr.args.map((a) => this.evalExpression(a));
          const fnEnv = new Environment(initMethod.closure);
          fnEnv.define("this", instance);
          initMethod.params.forEach((p, i) => fnEnv.define(p, args[i] || new XNull()));
          const prevEnv = this.env;
          this.env = fnEnv;
          for (const s of initMethod.body) {
            this.evalStatement(s);
          }
          this.env = prevEnv;
        }
        return instance;
      }
      case "ThisExpression": {
        return this.env.lookup("this");
      }
      default:
        return new XNull();
    }
  }
  evalInfix(expr) {
    const left = this.evalExpression(expr.left);
    const right = this.evalExpression(expr.right);
    const lv = left.value;
    const rv = right.value;
    switch (expr.operator) {
      case "+":
        return typeof lv === "string" || typeof rv === "string" ? new XString(String(lv) + String(rv)) : new XNumber(Number(lv) + Number(rv));
      case "-":
        return new XNumber(Number(lv) - Number(rv));
      case "*":
        return new XNumber(Number(lv) * Number(rv));
      case "/":
        return new XNumber(Number(lv) / Number(rv));
      case "%":
        return new XNumber(Number(lv) % Number(rv));
      case "==":
        return new XBoolean(valuesEqual(left, right));
      case "!=":
        return new XBoolean(!valuesEqual(left, right));
      case ">":
        return new XBoolean(Number(lv) > Number(rv));
      case "<":
        return new XBoolean(Number(lv) < Number(rv));
      case ">=":
        return new XBoolean(Number(lv) >= Number(rv));
      case "<=":
        return new XBoolean(Number(lv) <= Number(rv));
      case "&&":
        return new XBoolean(isTruthy(left) && isTruthy(right));
      case "||":
        return new XBoolean(isTruthy(left) || isTruthy(right));
      default:
        return new XNull();
    }
  }
  evalPrefix(expr) {
    const right = this.evalExpression(expr.right);
    switch (expr.operator) {
      case "-":
        return new XNumber(-right.value);
      case "!":
        return new XBoolean(!isTruthy(right));
      default:
        return new XNull();
    }
  }
  evalCall(expr) {
    let callee;
    let thisInstance = null;
    if (expr.callee.kind === "MemberExpression") {
      const obj = this.evalExpression(expr.callee.object);
      if (obj instanceof XInstance) {
        thisInstance = obj;
        if (obj.fields.has(expr.callee.property.value)) {
          callee = obj.fields.get(expr.callee.property.value);
        } else if (obj.klass.methods.has(expr.callee.property.value)) {
          callee = obj.klass.methods.get(expr.callee.property.value);
        } else {
          throw new Error(`Property or method '${expr.callee.property.value}' not found on instance`);
        }
      } else if (obj instanceof XObject) {
        callee = obj.properties.get(expr.callee.property.value) || new XNull();
      } else {
        throw new Error(`Cannot call method on ${obj.type}`);
      }
    } else {
      callee = this.evalExpression(expr.callee);
    }
    const args = expr.args.map((a) => this.evalExpression(a));
    if (callee instanceof XBuiltinFunction) return callee.fn(args, this.env);
    if (callee instanceof XFunction) {
      const fnEnv = new Environment(callee.closure);
      if (thisInstance) {
        fnEnv.define("this", thisInstance);
      }
      callee.params.forEach((p, i) => fnEnv.define(p, args[i] || new XNull()));
      const prevEnv = this.env;
      this.env = fnEnv;
      let result = new XNull();
      for (const s of callee.body) {
        result = this.evalStatement(s);
      }
      this.env = prevEnv;
      return result;
    }
    throw new Error(`Not callable: ${callee.type}`);
  }
  /**
   * Get the exported symbols as an Environment.
   * Only meaningful when moduleMode is true.
   */
  getExports() {
    const exportEnv = new Environment();
    for (const symbol of this.exportedSymbols) {
      exportEnv.define(symbol, this.globalEnv.lookup(symbol));
    }
    return exportEnv;
  }
};

// src/runtime/module.ts
import { readFileSync as readFileSync2, existsSync as existsSync2 } from "fs";
import { resolve as resolve2, dirname } from "path";
var ModuleSystem = class {
  loadedModules = /* @__PURE__ */ new Map();
  loadingStack = /* @__PURE__ */ new Set();
  basePath;
  constructor(basePath) {
    this.basePath = basePath;
  }
  /**
   * Load a module and return its exported environment.
   * Handles caching and circular import detection.
   */
  loadModule(sourcePath, currentFile) {
    const fullPath = this.resolvePath(sourcePath, currentFile);
    if (this.loadingStack.has(fullPath)) {
      throw new Error(`Circular import detected: '${sourcePath}' (resolved to '${fullPath}')`);
    }
    if (this.loadedModules.has(fullPath)) {
      return this.loadedModules.get(fullPath);
    }
    if (!existsSync2(fullPath)) {
      throw new Error(`Module not found: '${sourcePath}' (resolved to '${fullPath}')`);
    }
    this.loadingStack.add(fullPath);
    const source = readFileSync2(fullPath, "utf-8");
    const interpreter = new Interpreter(source, {
      moduleMode: true,
      currentFile: fullPath,
      moduleSystem: this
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
  resolvePath(importPath, currentFile) {
    const currentDir = currentFile ? dirname(currentFile) : this.basePath;
    return resolve2(currentDir, importPath);
  }
};

// src/cli/commands/run.ts
function runFile(filePath, cwd, options) {
  const fullPath = resolve3(cwd, filePath);
  if (!existsSync3(fullPath)) {
    logger.error(`File not found: ${filePath}`);
    process.exit(1);
  }
  try {
    const source = readFileSync3(fullPath, "utf-8");
    if (options?.vm) {
      const program = new Parser(source).parse();
      const compiler = new BytecodeCompiler();
      const chunk = compiler.compile(program);
      const vm = new VM();
      vm.execute(chunk);
      logger.success("Execution completed (VM mode).");
    } else {
      const basePath = dirname2(fullPath);
      const moduleSystem = new ModuleSystem(basePath);
      new Interpreter(source, { currentFile: fullPath, moduleSystem }).interpret();
    }
  } catch (err) {
    logger.error(`Runtime error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

// src/cli/commands/repl.ts
import * as readline from "readline";
function show(val) {
  switch (val.type) {
    case "NUMBER" /* NUMBER */:
      return String(val.value);
    case "STRING" /* STRING */:
      return `"${val.value}"`;
    case "BOOLEAN" /* BOOLEAN */:
      return String(val.value);
    case "NULL" /* NULL */:
      return "null";
    case "LIST" /* LIST */:
      return `[${val.elements.map(show).join(", ")}]`;
    case "OBJECT" /* OBJECT */: {
      const entries = [];
      val.properties.forEach((v, k) => entries.push(`${k}: ${show(v)}`));
      return `{ ${entries.join(", ")} }`;
    }
    default:
      return String(val);
  }
}
function startRepl() {
  logger.success("XCODE Interactive Shell v0.1.0");
  logger.info("Type .exit to quit, .help for help\n");
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "\x1B[32m>\x1B[0m "
  });
  rl.prompt();
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (trimmed === ".exit" || trimmed === ".quit") {
      rl.close();
      return;
    }
    if (trimmed === ".help") {
      logger.info(".exit/.quit - Exit | .help - Help | <expr> - Evaluate");
      rl.prompt();
      return;
    }
    if (trimmed === "") {
      rl.prompt();
      return;
    }
    try {
      const result = new Interpreter(trimmed).interpret();
      safeWrite(process.stdout, `\x1B[35m${show(result)}\x1B[0m
`);
    } catch (err) {
      logger.error(String(err));
    }
    rl.prompt();
  });
  rl.on("close", () => {
    process.stdout.write("Goodbye!\n");
    process.exit(0);
  });
}

// src/cli/commands/install.ts
import { execSync } from "child_process";
import { resolve as resolve4 } from "path";
import { fileURLToPath } from "url";
import { dirname as dirname3 } from "path";
var __filename = fileURLToPath(import.meta.url);
var __dirname = dirname3(__filename);
function installPackage(pkg, cwd) {
  const xpmPath = resolve4(__dirname, "..", "..", "..", "dist", "xpm.js");
  execSync(`node "${xpmPath}" install ${pkg}`, {
    cwd,
    stdio: "inherit"
  });
}

// src/cli/index.ts
function createCLI() {
  const program = new Command();
  program.name("xcode").description("XCODE Programming Language").version("0.1.0");
  program.command("init <name>").description("Create a new XCODE project").action((name) => initProject(name, process.cwd()));
  program.command("compile <file>").description("Compile an XCODE source file").option("--bytecode", "Output compiled bytecode as JSON").action((file, options) => compileFile(file, process.cwd(), options));
  program.command("run <file>").description("Run an XCODE source file").option("--vm", "Use bytecode VM instead of tree-walking interpreter").action((file, options) => runFile(file, process.cwd(), options));
  program.command("repl").description("Start interactive REPL shell").action(() => startRepl());
  program.command("install <package>").description("Install a package").action((pkg) => installPackage(pkg, process.cwd()));
  return program;
}

// src/index.ts
async function main() {
  if (process.platform === "win32") {
    try {
      const { execSync: execSync2 } = await import("child_process");
      execSync2("chcp 936", { stdio: "ignore" });
    } catch {
    }
  }
  const program = createCLI();
  await program.parseAsync(process.argv);
}
main().catch((err) => {
  logger.error(`Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
//# sourceMappingURL=index.js.map
