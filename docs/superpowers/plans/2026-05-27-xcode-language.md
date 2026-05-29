# XCODE 编程语言 - 完整实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 设计并实现 XCODE 创新编程语言的完整编译器工具链和运行时系统，提供自然语言风格语法、丰富内置库、跨平台CLI工具。

**Architecture:** 采用 TypeScript/Node.js 构建编译器前端（词法分析→语法分析→解析器→AST→解释执行器），使用 Commander.js 构建CLI工具链。编译器采用经典的流水线架构。运行时内置丰富的标准库（IO、数学、字符串、集合、时间等）。CLI提供项目初始化、编译、运行、REPL交互式等全流程支持。

**Tech Stack:** TypeScript 5.x, Node.js 22.x, Commander.js (CLI), Vitest (测试), esbuild (构建打包)

**源文件扩展名:** `.xc`

---

## 项目文件结构

```
e:\code\XCODE\
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── build.mjs
├── .npmrc
├── src/
│   ├── index.ts                       # 主入口，CLI注册
│   ├── cli/
│   │   ├── commands/
│   │   │   ├── init.ts                # xcode init <name>
│   │   │   ├── compile.ts             # xcode compile <file>
│   │   │   ├── run.ts                 # xcode run <file>
│   │   │   └── repl.ts                # xcode repl (交互式)
│   │   └── index.ts                   # CLI程序注册与配置
│   ├── compiler/
│   │   ├── lexer/
│   │   │   ├── tokenizer.ts           # 词法分析器核心
│   │   │   └── tokens.ts              # Token类型定义
│   │   ├── parser/
│   │   │   ├── parser.ts              # 语法分析器（递归下降）
│   │   │   └── ast.ts                 # AST节点类型定义
│   │   ├── codegen/
│   │   │   └── interpreter.ts         # AST解释执行器
│   │   └── errors/
│   │       └── diagnostics.ts         # 错误诊断与修复建议
│   ├── runtime/
│   │   ├── environment.ts             # 运行时环境（变量作用域）
│   │   ├── values.ts                  # 运行时值类型系统
│   │   └── builtins/
│   │       ├── index.ts               # 内置函数注册中心
│   │       ├── io.ts                  # 输入输出
│   │       ├── math.ts                # 数学函数
│   │       ├── string.ts              # 字符串操作
│   │       ├── list.ts                # 列表操作
│   │       ├── time.ts                # 时间操作
│   │       ├── json.ts                # JSON序列化
│   │       └── system.ts              # 系统操作
│   ├── utils/
│   │   ├── logger.ts                  # 日志工具
│   │   └── config.ts                  # 项目配置读取
│   └── types/
│       └── index.ts                   # 全局类型定义
├── tests/
│   ├── lexer/
│   │   └── tokenizer.test.ts
│   ├── parser/
│   │   └── parser.test.ts
│   ├── interpreter/
│   │   └── interpreter.test.ts
│   ├── runtime/
│   │   └── builtins.test.ts
│   └── cli/
│       └── commands.test.ts
├── examples/
│   ├── hello.xc
│   ├── calculator.xc
│   ├── fibonacci.xc
│   └── todo.xc
└── bin/
    └── xcode.js                       # CLI入口
```

---

## XCODE 语言语法规范 (MVP)

### 变量声明
```
let name = "World"
let age = 25
let pi = 3.14159
let isActive = true
let items = [1, 2, 3]
let person = { name: "John", age: 30 }
```

### 函数定义
```
function greet(name) {
    print("Hello, " + name + "!")
}

function add(a, b) {
    return a + b
}
```

### 控制流
```
if age >= 18 {
    print("Adult")
} else if age >= 13 {
    print("Teenager")
} else {
    print("Child")
}
```

### 循环
```
for i in 1..10 {
    print(i)
}

for item in items {
    print(item)
}

while count > 0 {
    count = count - 1
}
```

### 注释
```
// 这是单行注释
/* 这是
   多行注释 */
```

### 内置函数调用
```
print("Hello World")
let result = math.abs(-42)
let upperName = string.upper("hello")
let sorted = list.sort([3, 1, 2])
let time = time.now()
let data = json.parse('{"key": "value"}')
```

---

## Phase 1: 项目基础与核心工具链 (MVP)

### Task 1: 项目初始化与构建配置

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `build.mjs`
- Create: `bin/xcode.js`
- Create: `.npmrc`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "xcode-lang",
  "version": "0.1.0",
  "description": "XCODE - An innovative programming language for everyone",
  "main": "dist/index.js",
  "bin": {
    "xcode": "./bin/xcode.js"
  },
  "scripts": {
    "build": "node build.mjs",
    "dev": "tsx watch src/index.ts",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit",
    "lint": "tsc --noEmit"
  },
  "keywords": ["programming-language", "compiler", "xcode"],
  "license": "MIT",
  "devDependencies": {
    "@types/node": "^22.0.0",
    "esbuild": "^0.25.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0"
  },
  "dependencies": {
    "chalk": "^5.4.0",
    "commander": "^13.1.0"
  }
}
```

Run: `npm install`

- [ ] **Step 2: 创建 tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "sourceMap": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: 创建 vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
```

- [ ] **Step 4: 创建构建脚本 build.mjs**

```javascript
import * as esbuild from 'esbuild';
import { rmSync } from 'fs';

rmSync('dist', { recursive: true, force: true });

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'dist/index.js',
  format: 'esm',
  sourcemap: true,
  external: [],
  banner: {
    js: '#!/usr/bin/env node',
  },
});

console.log('Build complete: dist/index.js');
```

- [ ] **Step 5: 创建CLI入口 bin/xcode.js**

```javascript
#!/usr/bin/env node
import('../dist/index.js');
```

- [ ] **Step 6: 创建npm镜像配置 .npmrc**

```
registry=https://registry.npmmirror.com
```

- [ ] **Step 7: 运行安装和构建验证**

```bash
npm install
node build.mjs
node dist/index.js --help
```

Expected: 构建成功，dist/index.js 生成，无错误

- [ ] **Step 8: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts build.mjs bin/xcode.js .npmrc
git commit -m "feat: project initialization with TypeScript, esbuild, vitest"
```

---

### Task 2: Token类型定义与词法分析器

**Files:**
- Create: `src/compiler/lexer/tokens.ts`
- Create: `src/compiler/lexer/tokenizer.ts`
- Create: `src/types/index.ts`
- Create: `tests/lexer/tokenizer.test.ts`

- [ ] **Step 1: 创建全局类型定义 `src/types/index.ts`**

```typescript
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
```

- [ ] **Step 2: 创建Token类型定义 `src/compiler/lexer/tokens.ts`**

```typescript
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
```

- [ ] **Step 3: 创建词法分析器 `src/compiler/lexer/tokenizer.ts`**

```typescript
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
```

- [ ] **Step 4: 编写测试 `tests/lexer/tokenizer.test.ts`**

```typescript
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
    expect(tokens[2].value).toBe('world');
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
```

- [ ] **Step 5: 运行测试**

```bash
npx vitest run tests/lexer/tokenizer.test.ts
```

Expected: 所有测试 PASS

- [ ] **Step 6: Commit**

```bash
git add src/compiler/lexer/ src/types/ tests/lexer/
git commit -m "feat: implement tokenizer with full keyword, operator, and literal support"
```

---

### Task 3: AST节点定义与递归下降解析器

**Files:**
- Create: `src/compiler/parser/ast.ts`
- Create: `src/compiler/parser/parser.ts`
- Create: `tests/parser/parser.test.ts`

- [ ] **Step 1: 创建AST节点定义 `src/compiler/parser/ast.ts`**

```typescript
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
```

- [ ] **Step 2: 创建递归下降解析器 `src/compiler/parser/parser.ts`**

```typescript
import { Tokenizer } from '../lexer/tokenizer';
import { Token, TokenType } from '../lexer/tokens';
import {
  Program, Statement, Expression, LetStatement, ExpressionStatement, BlockStatement,
  FunctionDeclaration, FunctionExpression, ReturnStatement, IfStatement, WhileStatement,
  ForStatement, InfixExpression, PrefixExpression, CallExpression, MemberExpression,
  IndexExpression, AssignmentExpression, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, NullLiteral, ListLiteral, ObjectLiteral, RangeExpression,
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
  [TokenType.LBRACKET]: Precedence.MEMBER,
};

export class Parser {
  private tokens: Token[];
  private position = 0;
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
      default: return this.parseExpressionStatement();
    }
  }

  private parseLetStatement(): LetStatement {
    this.nextToken();
    const name: Identifier = { kind: 'Identifier', value: this.currentToken.lexeme };
    this.expectPeek(TokenType.EQUALS);
    this.nextToken();
    const value = this.parseExpression(Precedence.LOWEST);
    return { kind: 'LetStatement', name, value };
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
    this.expectPeek(TokenType.LBRACE);
    this.nextToken();
    const body = this.parseBlockBody();
    return { kind: 'FunctionDeclaration', name, params, body };
  }

  private parseFunctionExpression(): FunctionExpression {
    this.nextToken();
    let params: Identifier[] = [];
    if (this.currentToken.type === TokenType.LPAREN) {
      params = this.parseFunctionParams();
    }
    this.expectPeek(TokenType.LBRACE);
    this.nextToken();
    return { kind: 'FunctionExpression', params, body: this.parseBlockBody() };
  }

  private parseFunctionParams(): Identifier[] {
    this.nextToken();
    const params: Identifier[] = [];
    if (this.currentToken.type === TokenType.RPAREN) return params;
    params.push({ kind: 'Identifier', value: this.currentToken.lexeme });
    this.nextToken();
    while (this.currentToken.type === TokenType.COMMA) {
      this.nextToken();
      params.push({ kind: 'Identifier', value: this.currentToken.lexeme });
      this.nextToken();
    }
    return params;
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
        this.expectPeek(TokenType.LBRACE);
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
```

- [ ] **Step 3: 编写测试 `tests/parser/parser.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { Parser } from '../../src/compiler/parser/parser';
import { LetStatement, FunctionDeclaration, IfStatement, WhileStatement, ForStatement,
  InfixExpression, CallExpression, NumberLiteral, StringLiteral, ListLiteral, ObjectLiteral } from '../../src/compiler/parser/ast';

function parse(source: string) {
  return new Parser(source).parse();
}

describe('Parser', () => {
  it('should parse let statement', () => {
    const prog = parse('let x = 42');
    const stmt = prog.body[0] as LetStatement;
    expect(stmt.kind).toBe('LetStatement');
    expect(stmt.name.value).toBe('x');
    expect((stmt.value as NumberLiteral).value).toBe(42);
  });

  it('should respect operator precedence (1+2*3)', () => {
    const prog = parse('let x = 1 + 2 * 3');
    const expr = (prog.body[0] as LetStatement).value as InfixExpression;
    expect(expr.operator).toBe('+');
    expect((expr.right as InfixExpression).operator).toBe('*');
  });

  it('should parse function declaration', () => {
    const prog = parse('function add(a, b) {\n  return a + b\n}');
    const fn = prog.body[0] as FunctionDeclaration;
    expect(fn.name.value).toBe('add');
    expect(fn.params).toHaveLength(2);
    expect(fn.body).toHaveLength(1);
  });

  it('should parse if-else', () => {
    const prog = parse('if x > 0 {\n  print("p")\n} else {\n  print("n")\n}');
    const stmt = prog.body[0] as IfStatement;
    expect(stmt.consequence).toHaveLength(1);
    expect(stmt.alternative).toHaveLength(1);
  });

  it('should parse while loop', () => {
    const prog = parse('while c > 0 {\n  c = c - 1\n}');
    expect((prog.body[0] as WhileStatement).body).toHaveLength(1);
  });

  it('should parse for-in loop', () => {
    const prog = parse('for i in 1..10 {\n  print(i)\n}');
    expect((prog.body[0] as ForStatement).variable.value).toBe('i');
  });

  it('should parse list and object literals', () => {
    const prog1 = parse('let a = [1, "two", true]');
    expect(((prog1.body[0] as LetStatement).value as ListLiteral).elements).toHaveLength(3);
    const prog2 = parse('let o = { name: "J", age: 30 }');
    expect(((prog2.body[0] as LetStatement).value as ObjectLiteral).properties.size).toBe(2);
  });

  it('should parse call and member expressions', () => {
    const prog = parse('print("hello")');
    const call = ((prog.body[0] as any).expression as CallExpression);
    expect(call.args).toHaveLength(1);
  });
});
```

- [ ] **Step 4: 运行测试**

```bash
npx vitest run tests/parser/parser.test.ts
```

Expected: 所有测试 PASS

- [ ] **Step 5: Commit**

```bash
git add src/compiler/parser/ tests/parser/
git commit -m "feat: implement recursive descent parser with full AST support"
```

---

### Task 4: 运行时值系统与环境

**Files:**
- Create: `src/runtime/values.ts`
- Create: `src/runtime/environment.ts`
- Create: `tests/runtime/values.test.ts`

- [ ] **Step 1: 创建运行时值系统 `src/runtime/values.ts`**

```typescript
import { Statement } from '../compiler/parser/ast';
import { Environment } from './environment';

export enum ValueType {
  NUMBER = 'NUMBER', STRING = 'STRING', BOOLEAN = 'BOOLEAN', NULL = 'NULL',
  LIST = 'LIST', OBJECT = 'OBJECT', FUNCTION = 'FUNCTION', BUILTIN_FUNCTION = 'BUILTIN_FUNCTION',
}

export interface RuntimeValue { type: ValueType; }

export class XNumber implements RuntimeValue {
  type = ValueType.NUMBER;
  constructor(public value: number) {}
}

export class XString implements RuntimeValue {
  type = ValueType.STRING;
  constructor(public value: string) {}
}

export class XBoolean implements RuntimeValue {
  type = ValueType.BOOLEAN;
  constructor(public value: boolean) {}
}

export class XNull implements RuntimeValue {
  type = ValueType.NULL;
  value = null;
}

export class XList implements RuntimeValue {
  type = ValueType.LIST;
  constructor(public elements: RuntimeValue[]) {}
}

export class XObject implements RuntimeValue {
  type = ValueType.OBJECT;
  constructor(public properties: Map<string, RuntimeValue>) {}
}

export class XFunction implements RuntimeValue {
  type = ValueType.FUNCTION;
  constructor(
    public name: string,
    public params: string[],
    public body: Statement[],
    public closure: Environment,
  ) {}
}

export class XBuiltinFunction implements RuntimeValue {
  type = ValueType.BUILTIN_FUNCTION;
  constructor(
    public name: string,
    public fn: (args: RuntimeValue[], env: Environment) => RuntimeValue,
  ) {}
}

export function isTruthy(value: RuntimeValue): boolean {
  if (value instanceof XNull) return false;
  if (value instanceof XBoolean) return value.value;
  if (value instanceof XNumber) return value.value !== 0;
  if (value instanceof XString) return value.value !== '';
  if (value instanceof XList) return value.elements.length > 0;
  return true;
}

export function valuesEqual(a: RuntimeValue, b: RuntimeValue): boolean {
  if (a instanceof XNull && b instanceof XNull) return true;
  if (a instanceof XNumber && b instanceof XNumber) return a.value === b.value;
  if (a instanceof XString && b instanceof XString) return a.value === b.value;
  if (a instanceof XBoolean && b instanceof XBoolean) return a.value === b.value;
  return false;
}
```

- [ ] **Step 2: 创建运行时环境 `src/runtime/environment.ts`**

```typescript
import { RuntimeValue } from './values';

export class Environment {
  private variables: Map<string, RuntimeValue> = new Map();
  private parent: Environment | null;

  constructor(parent?: Environment) {
    this.parent = parent || null;
  }

  define(name: string, value: RuntimeValue): void {
    this.variables.set(name, value);
  }

  lookup(name: string): RuntimeValue {
    if (this.variables.has(name)) return this.variables.get(name)!;
    if (this.parent) return this.parent.lookup(name);
    throw new Error(`Undefined variable: '${name}'`);
  }

  assign(name: string, value: RuntimeValue): void {
    if (this.variables.has(name)) { this.variables.set(name, value); return; }
    if (this.parent) { this.parent.assign(name, value); return; }
    throw new Error(`Cannot assign to undefined variable: '${name}'`);
  }

  has(name: string): boolean {
    if (this.variables.has(name)) return true;
    if (this.parent) return this.parent.has(name);
    return false;
  }
}
```

- [ ] **Step 3: 编写测试 `tests/runtime/values.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { XNumber, XString, XBoolean, XNull, XList, XObject, XFunction, ValueType } from '../../src/runtime/values';
import { Environment } from '../../src/runtime/environment';

describe('Runtime Values', () => {
  it('should create basic values', () => {
    expect(new XNumber(42).value).toBe(42);
    expect(new XString('hello').value).toBe('hello');
    expect(new XBoolean(true).value).toBe(true);
  });

  it('should create XList', () => {
    const list = new XList([new XNumber(1), new XString('two')]);
    expect(list.elements).toHaveLength(2);
  });

  it('should create XObject', () => {
    const obj = new XObject(new Map([['name', new XString('John')]]));
    expect(obj.properties.get('name')).toBeInstanceOf(XString);
  });
});

describe('Environment', () => {
  it('should set and get variables', () => {
    const env = new Environment();
    env.define('x', new XNumber(42));
    expect((env.lookup('x') as XNumber).value).toBe(42);
  });

  it('should support nested scopes', () => {
    const parent = new Environment();
    parent.define('x', new XNumber(10));
    const child = new Environment(parent);
    child.define('y', new XNumber(20));
    expect((child.lookup('x') as XNumber).value).toBe(10);
    expect((child.lookup('y') as XNumber).value).toBe(20);
  });

  it('should throw on undefined variable', () => {
    expect(() => new Environment().lookup('nonexistent')).toThrow();
  });

  it('should reassign variables', () => {
    const env = new Environment();
    env.define('x', new XNumber(10));
    env.assign('x', new XNumber(20));
    expect((env.lookup('x') as XNumber).value).toBe(20);
  });
});
```

- [ ] **Step 4: 运行测试**

```bash
npx vitest run tests/runtime/values.test.ts
```

Expected: 所有测试 PASS

- [ ] **Step 5: Commit**

```bash
git add src/runtime/values.ts src/runtime/environment.ts tests/runtime/
git commit -m "feat: implement runtime value system and scoped environment"
```

---

### Task 5: 内置函数库

**Files:**
- Create: `src/runtime/builtins/index.ts`
- Create: `src/runtime/builtins/io.ts`
- Create: `src/runtime/builtins/math.ts`
- Create: `src/runtime/builtins/string.ts`
- Create: `src/runtime/builtins/list.ts`
- Create: `src/runtime/builtins/time.ts`
- Create: `src/runtime/builtins/json.ts`
- Create: `src/runtime/builtins/system.ts`
- Create: `tests/runtime/builtins.test.ts`

- [ ] **Step 1: 创建 `src/runtime/builtins/io.ts`**

```typescript
import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNull, XString, ValueType } from '../values';

export function registerIO(env: Environment): void {
  env.define('print', new XBuiltinFunction('print', (args: RuntimeValue[]) => {
    const output = args.map(arg => {
      switch (arg.type) {
        case ValueType.STRING: return (arg as XString).value;
        case ValueType.NUMBER: return String((arg as any).value);
        case ValueType.BOOLEAN: return String((arg as any).value);
        case ValueType.NULL: return 'null';
        default: return String((arg as any).value);
      }
    }).join(' ');
    process.stdout.write(output + '\n');
    return new XNull();
  }));
}
```

- [ ] **Step 2: 创建 `src/runtime/builtins/math.ts`**

```typescript
import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XObject } from '../values';

export function registerMath(env: Environment): void {
  const mathObj = new XObject(new Map());
  mathObj.properties.set('abs', new XBuiltinFunction('abs', (args) => new XNumber(Math.abs((args[0] as XNumber).value))));
  mathObj.properties.set('round', new XBuiltinFunction('round', (args) => new XNumber(Math.round((args[0] as XNumber).value))));
  mathObj.properties.set('ceil', new XBuiltinFunction('ceil', (args) => new XNumber(Math.ceil((args[0] as XNumber).value))));
  mathObj.properties.set('floor', new XBuiltinFunction('floor', (args) => new XNumber(Math.floor((args[0] as XNumber).value))));
  mathObj.properties.set('random', new XBuiltinFunction('random', () => new XNumber(Math.random())));
  mathObj.properties.set('sqrt', new XBuiltinFunction('sqrt', (args) => new XNumber(Math.sqrt((args[0] as XNumber).value))));
  mathObj.properties.set('sin', new XBuiltinFunction('sin', (args) => new XNumber(Math.sin((args[0] as XNumber).value))));
  mathObj.properties.set('cos', new XBuiltinFunction('cos', (args) => new XNumber(Math.cos((args[0] as XNumber).value))));
  mathObj.properties.set('max', new XBuiltinFunction('max', (args) => new XNumber(Math.max((args[0] as XNumber).value, (args[1] as XNumber).value))));
  mathObj.properties.set('min', new XBuiltinFunction('min', (args) => new XNumber(Math.min((args[0] as XNumber).value, (args[1] as XNumber).value))));
  mathObj.properties.set('pow', new XBuiltinFunction('pow', (args) => new XNumber(Math.pow((args[0] as XNumber).value, (args[1] as XNumber).value))));
  env.define('math', mathObj);
}
```

- [ ] **Step 3: 创建 `src/runtime/builtins/string.ts`**

```typescript
import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XString, XList, XBoolean, XObject } from '../values';

export function registerString(env: Environment): void {
  const strObj = new XObject(new Map());
  strObj.properties.set('length', new XBuiltinFunction('length', (args) => new XNumber((args[0] as XString).value.length)));
  strObj.properties.set('upper', new XBuiltinFunction('upper', (args) => new XString((args[0] as XString).value.toUpperCase())));
  strObj.properties.set('lower', new XBuiltinFunction('lower', (args) => new XString((args[0] as XString).value.toLowerCase())));
  strObj.properties.set('trim', new XBuiltinFunction('trim', (args) => new XString((args[0] as XString).value.trim())));
  strObj.properties.set('split', new XBuiltinFunction('split', (args) => {
    const parts = (args[0] as XString).value.split((args[1] as XString).value);
    return new XList(parts.map((p: string) => new XString(p)));
  }));
  strObj.properties.set('join', new XBuiltinFunction('join', (args) => {
    const joined = (args[0] as XList).elements.map((e) => (e as XString).value).join((args[1] as XString).value);
    return new XString(joined);
  }));
  strObj.properties.set('replace', new XBuiltinFunction('replace', (args) =>
    new XString((args[0] as XString).value.split((args[1] as XString).value).join((args[2] as XString).value))
  ));
  strObj.properties.set('contains', new XBuiltinFunction('contains', (args) =>
    new XBoolean((args[0] as XString).value.includes((args[1] as XString).value))
  ));
  env.define('string', strObj);
}
```

- [ ] **Step 4: 创建 `src/runtime/builtins/list.ts`**

```typescript
import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XList, XBoolean, XObject } from '../values';

export function registerList(env: Environment): void {
  const listObj = new XObject(new Map());
  listObj.properties.set('length', new XBuiltinFunction('length', (args) => new XNumber((args[0] as XList).elements.length)));
  listObj.properties.set('push', new XBuiltinFunction('push', (args) => new XList([...(args[0] as XList).elements, args[1]])));
  listObj.properties.set('pop', new XBuiltinFunction('pop', (args) => new XList((args[0] as XList).elements.slice(0, -1))));
  listObj.properties.set('first', new XBuiltinFunction('first', (args) => (args[0] as XList).elements[0] || new XList([])));
  listObj.properties.set('last', new XBuiltinFunction('last', (args) => {
    const elems = (args[0] as XList).elements;
    return elems[elems.length - 1] || new XList([]);
  }));
  listObj.properties.set('sort', new XBuiltinFunction('sort', (args) => {
    const sorted = [...(args[0] as XList).elements].sort((a, b) => {
      if (a instanceof XNumber && b instanceof XNumber) return a.value - b.value;
      return 0;
    });
    return new XList(sorted);
  }));
  listObj.properties.set('reverse', new XBuiltinFunction('reverse', (args) => new XList([...(args[0] as XList).elements].reverse())));
  listObj.properties.set('slice', new XBuiltinFunction('slice', (args) =>
    new XList((args[0] as XList).elements.slice((args[1] as XNumber).value, (args[2] as XNumber).value))
  ));
  env.define('list', listObj);
}
```

- [ ] **Step 5: 创建 `src/runtime/builtins/time.ts`**

```typescript
import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNumber, XString, XObject } from '../values';

export function registerTime(env: Environment): void {
  const timeObj = new XObject(new Map());
  timeObj.properties.set('now', new XBuiltinFunction('now', () => new XNumber(Date.now())));
  timeObj.properties.set('formatDate', new XBuiltinFunction('formatDate', (args) => {
    const date = new Date((args[0] as XNumber).value);
    const pad = (n: number) => String(n).padStart(2, '0');
    let fmt = (args[1] as XString).value || 'YYYY-MM-DD HH:mm:ss';
    fmt = fmt.replace('YYYY', String(date.getFullYear()))
      .replace('MM', pad(date.getMonth() + 1))
      .replace('DD', pad(date.getDate()))
      .replace('HH', pad(date.getHours()))
      .replace('mm', pad(date.getMinutes()))
      .replace('ss', pad(date.getSeconds()));
    return new XString(fmt);
  }));
  env.define('time', timeObj);
}
```

- [ ] **Step 6: 创建 `src/runtime/builtins/json.ts`**

```typescript
import { Environment, RuntimeValue, XBuiltinFunction, XString, XNumber, XBoolean, XNull, XList, XObject, ValueType } from '../..';

function toJS(val: RuntimeValue): unknown {
  switch (val.type) {
    case ValueType.NUMBER: return (val as XNumber).value;
    case ValueType.STRING: return (val as XString).value;
    case ValueType.BOOLEAN: return (val as XBoolean).value;
    case ValueType.NULL: return null;
    case ValueType.LIST: return (val as XList).elements.map(toJS);
    case ValueType.OBJECT: {
      const obj: Record<string, unknown> = {};
      (val as XObject).properties.forEach((v, k) => { obj[k] = toJS(v); });
      return obj;
    }
    default: return null;
  }
}

function fromJS(val: unknown): RuntimeValue {
  if (val === null || val === undefined) return new XNull();
  if (typeof val === 'number') return new XNumber(val);
  if (typeof val === 'string') return new XString(val);
  if (typeof val === 'boolean') return new XBoolean(val);
  if (Array.isArray(val)) return new XList(val.map(fromJS));
  if (typeof val === 'object') {
    const map = new Map<string, RuntimeValue>();
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      map.set(k, fromJS(v));
    }
    return new XObject(map);
  }
  return new XNull();
}

export function registerJSON(env: Environment): void {
  const jsonObj = new XObject(new Map());
  jsonObj.properties.set('stringify', new XBuiltinFunction('stringify', (args) => new XString(JSON.stringify(toJS(args[0])))));
  jsonObj.properties.set('parse', new XBuiltinFunction('parse', (args) => fromJS(JSON.parse((args[0] as XString).value))));
  env.define('json', jsonObj);
}
```

- [ ] **Step 7: 创建 `src/runtime/builtins/system.ts`**

```typescript
import { Environment } from '../environment';
import { RuntimeValue, XBuiltinFunction, XNull, XObject } from '../values';

export function registerSystem(env: Environment): void {
  const sysObj = new XObject(new Map());
  sysObj.properties.set('exit', new XBuiltinFunction('exit', (args) => {
    process.exit(args.length > 0 ? Number((args[0] as any).value) : 0);
    return new XNull();
  }));
  env.define('system', sysObj);
}
```

- [ ] **Step 8: 创建注册中心 `src/runtime/builtins/index.ts`**

```typescript
import { Environment } from '../environment';
import { registerIO } from './io';
import { registerMath } from './math';
import { registerString } from './string';
import { registerList } from './list';
import { registerTime } from './time';
import { registerJSON } from './json';
import { registerSystem } from './system';

export function registerBuiltins(env: Environment): void {
  registerIO(env);
  registerMath(env);
  registerString(env);
  registerList(env);
  registerTime(env);
  registerJSON(env);
  registerSystem(env);
}
```

- [ ] **Step 9: 编写测试 `tests/runtime/builtins.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { registerBuiltins } from '../../src/runtime/builtins/index';
import { Environment } from '../../src/runtime/environment';
import { XNumber, XString, XObject, XList, XBuiltinFunction, ValueType } from '../../src/runtime/values';

function createEnv() { const env = new Environment(); registerBuiltins(env); return env; }

describe('Builtins - Math', () => {
  it('math.abs works', () => {
    const env = createEnv();
    const mathMod = env.lookup('math') as XObject;
    const absFn = mathMod.properties.get('abs') as XBuiltinFunction;
    expect((absFn.fn([new XNumber(-42)], env) as XNumber).value).toBe(42);
  });

  it('math.random returns [0,1)', () => {
    const env = createEnv();
    const fn = (env.lookup('math') as XObject).properties.get('random') as XBuiltinFunction;
    const r = (fn.fn([], env) as XNumber).value;
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThan(1);
  });
});

describe('Builtins - String', () => {
  it('string.length works', () => {
    const env = createEnv();
    const fn = (env.lookup('string') as XObject).properties.get('length') as XBuiltinFunction;
    expect((fn.fn([new XString('hello')], env) as XNumber).value).toBe(5);
  });

  it('string.upper works', () => {
    const env = createEnv();
    const fn = (env.lookup('string') as XObject).properties.get('upper') as XBuiltinFunction;
    expect((fn.fn([new XString('hello')], env) as XString).value).toBe('HELLO');
  });
});

describe('Builtins - List', () => {
  it('list.length works', () => {
    const env = createEnv();
    const fn = (env.lookup('list') as XObject).properties.get('length') as XBuiltinFunction;
    expect((fn.fn([new XList([new XNumber(1), new XNumber(2)])], env) as XNumber).value).toBe(2);
  });

  it('list.sort works', () => {
    const env = createEnv();
    const fn = (env.lookup('list') as XObject).properties.get('sort') as XBuiltinFunction;
    const result = fn.fn([new XList([new XNumber(3), new XNumber(1), new XNumber(2)])], env) as XList;
    expect(result.elements.map(e => (e as XNumber).value)).toEqual([1, 2, 3]);
  });
});
```

- [ ] **Step 10: 运行测试**

```bash
npx vitest run tests/runtime/builtins.test.ts
```

Expected: 所有测试 PASS

- [ ] **Step 11: Commit**

```bash
git add src/runtime/builtins/ tests/runtime/builtins.test.ts
git commit -m "feat: implement builtin library (IO, Math, String, List, Time, JSON, System)"
```

---

### Task 6: AST解释执行器

**Files:**
- Create: `src/compiler/codegen/interpreter.ts`
- Create: `tests/interpreter/interpreter.test.ts`

- [ ] **Step 1: 创建解释执行器 `src/compiler/codegen/interpreter.ts`**

```typescript
import { Parser } from '../parser/parser';
import { Program, Statement, Expression, LetStatement, ExpressionStatement,
  FunctionDeclaration, FunctionExpression, ReturnStatement, IfStatement, WhileStatement,
  ForStatement, InfixExpression, PrefixExpression, CallExpression, MemberExpression,
  IndexExpression, AssignmentExpression, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, NullLiteral, ListLiteral, ObjectLiteral, RangeExpression } from '../parser/ast';
import { RuntimeValue, XNumber, XString, XBoolean, XNull, XList, XObject,
  XFunction, XBuiltinFunction, ValueType, isTruthy, valuesEqual } from '../../runtime/values';
import { Environment } from '../../runtime/environment';
import { registerBuiltins } from '../../runtime/builtins/index';

export class Interpreter {
  private globalEnv: Environment;
  private env: Environment;
  private parser: Parser;
  private program: Program;

  constructor(source: string) {
    this.parser = new Parser(source);
    this.program = this.parser.parse();
    this.globalEnv = new Environment();
    this.env = this.globalEnv;
    registerBuiltins(this.globalEnv);
  }

  interpret(): RuntimeValue {
    let result: RuntimeValue = new XNull();
    for (const stmt of this.program.body) {
      result = this.evalStatement(stmt);
    }
    return result;
  }

  interpretExpression(): RuntimeValue {
    if (this.program.body.length === 0) return new XNull();
    const stmt = this.program.body[0];
    if (stmt.kind === 'LetStatement') return this.evalExpression(stmt.value);
    if (stmt.kind === 'ExpressionStatement') return this.evalExpression(stmt.expression);
    return this.evalStatement(stmt);
  }

  private evalStatement(stmt: Statement): RuntimeValue {
    switch (stmt.kind) {
      case 'LetStatement': {
        const value = this.evalExpression(stmt.value);
        this.env.define(stmt.name.value, value);
        return value;
      }
      case 'ExpressionStatement': return this.evalExpression(stmt.expression);
      case 'FunctionDeclaration': {
        const fn = new XFunction(stmt.name.value, stmt.params.map(p => p.value), stmt.body, this.env);
        this.env.define(stmt.name.value, fn);
        return fn;
      }
      case 'ReturnStatement': return stmt.value ? this.evalExpression(stmt.value) : new XNull();
      case 'IfStatement': {
        if (isTruthy(this.evalExpression(stmt.condition))) {
          return this.evalBlock(stmt.consequence);
        } else if (stmt.alternative) {
          return this.evalBlock(stmt.alternative);
        }
        return new XNull();
      }
      case 'WhileStatement': {
        let result: RuntimeValue = new XNull();
        while (isTruthy(this.evalExpression(stmt.condition))) {
          result = this.evalBlock(stmt.body);
        }
        return result;
      }
      case 'ForStatement': {
        const iterable = this.evalExpression(stmt.iterable);
        let result: RuntimeValue = new XNull();
        if (iterable instanceof XList) {
          for (const elem of iterable.elements) {
            const loopEnv = new Environment(this.env);
            const prev = this.env; this.env = loopEnv;
            this.env.define(stmt.variable.value, elem);
            result = this.evalBlock(stmt.body);
            this.env = prev;
          }
        } else if (stmt.iterable.kind === 'RangeExpression') {
          const range = stmt.iterable;
          const start = (this.evalExpression(range.start) as XNumber).value;
          const end = (this.evalExpression(range.end) as XNumber).value;
          for (let i = start; i <= end; i++) {
            const loopEnv = new Environment(this.env);
            const prev = this.env; this.env = loopEnv;
            this.env.define(stmt.variable.value, new XNumber(i));
            result = this.evalBlock(stmt.body);
            this.env = prev;
          }
        }
        return result;
      }
      default: return new XNull();
    }
  }

  private evalBlock(stmts: Statement[]): RuntimeValue {
    const blockEnv = new Environment(this.env);
    const prevEnv = this.env;
    this.env = blockEnv;
    let result: RuntimeValue = new XNull();
    for (const stmt of stmts) {
      result = this.evalStatement(stmt);
    }
    this.env = prevEnv;
    return result;
  }

  private evalExpression(expr: Expression): RuntimeValue {
    switch (expr.kind) {
      case 'Identifier': return this.env.lookup(expr.value);
      case 'NumberLiteral': return new XNumber(expr.value);
      case 'StringLiteral': return new XString(expr.value);
      case 'BooleanLiteral': return new XBoolean(expr.value);
      case 'NullLiteral': return new XNull();
      case 'ListLiteral': return new XList(expr.elements.map(e => this.evalExpression(e)));
      case 'ObjectLiteral': {
        const props = new Map<string, RuntimeValue>();
        expr.properties.forEach((v, k) => props.set(k, this.evalExpression(v)));
        return new XObject(props);
      }
      case 'InfixExpression': return this.evalInfix(expr);
      case 'PrefixExpression': return this.evalPrefix(expr);
      case 'CallExpression': return this.evalCall(expr);
      case 'MemberExpression': {
        const obj = this.evalExpression(expr.object);
        if (obj instanceof XObject) return obj.properties.get(expr.property.value) || new XNull();
        throw new Error(`Cannot access property of ${obj.type}`);
      }
      case 'IndexExpression': {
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
      case 'AssignmentExpression': {
        const value = this.evalExpression(expr.value);
        if (expr.target.kind === 'Identifier') this.env.assign(expr.target.value, value);
        return value;
      }
      case 'FunctionExpression': {
        return new XFunction('<fn>', expr.params.map(p => p.value), expr.body, this.env);
      }
      default: return new XNull();
    }
  }

  private evalInfix(expr: InfixExpression): RuntimeValue {
    const left = this.evalExpression(expr.left);
    const right = this.evalExpression(expr.right);
    const lv = (left as any).value;
    const rv = (right as any).value;
    switch (expr.operator) {
      case '+': return typeof lv === 'string' || typeof rv === 'string'
        ? new XString(String(lv) + String(rv)) : new XNumber(Number(lv) + Number(rv));
      case '-': return new XNumber(Number(lv) - Number(rv));
      case '*': return new XNumber(Number(lv) * Number(rv));
      case '/': return new XNumber(Number(lv) / Number(rv));
      case '%': return new XNumber(Number(lv) % Number(rv));
      case '==': return new XBoolean(valuesEqual(left, right));
      case '!=': return new XBoolean(!valuesEqual(left, right));
      case '>': return new XBoolean(Number(lv) > Number(rv));
      case '<': return new XBoolean(Number(lv) < Number(rv));
      case '>=': return new XBoolean(Number(lv) >= Number(rv));
      case '<=': return new XBoolean(Number(lv) <= Number(rv));
      case '&&': return new XBoolean(isTruthy(left) && isTruthy(right));
      case '||': return new XBoolean(isTruthy(left) || isTruthy(right));
      default: return new XNull();
    }
  }

  private evalPrefix(expr: PrefixExpression): RuntimeValue {
    const right = this.evalExpression(expr.right);
    switch (expr.operator) {
      case '-': return new XNumber(-(right as XNumber).value);
      case '!': return new XBoolean(!isTruthy(right));
      default: return new XNull();
    }
  }

  private evalCall(expr: CallExpression): RuntimeValue {
    let callee: RuntimeValue;
    if (expr.callee.kind === 'MemberExpression') {
      const obj = this.evalExpression(expr.callee.object);
      callee = (obj as XObject).properties.get(expr.callee.property.value) || new XNull();
    } else {
      callee = this.evalExpression(expr.callee);
    }
    const args = expr.args.map(a => this.evalExpression(a));
    if (callee instanceof XBuiltinFunction) return callee.fn(args, this.env);
    if (callee instanceof XFunction) {
      const fnEnv = new Environment(callee.closure);
      callee.params.forEach((p, i) => fnEnv.define(p, args[i] || new XNull()));
      const prevEnv = this.env;
      this.env = fnEnv;
      let result: RuntimeValue = new XNull();
      for (const s of callee.body) { result = this.evalStatement(s); }
      this.env = prevEnv;
      return result;
    }
    throw new Error(`Not callable: ${callee.type}`);
  }
}
```

- [ ] **Step 2: 编写测试 `tests/interpreter/interpreter.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { Interpreter } from '../../src/compiler/codegen/interpreter';
import { XNumber, XString, XBoolean, XList, XObject, ValueType } from '../../src/runtime/values';

function run(source: string) { return new Interpreter(source).interpret(); }

describe('Interpreter', () => {
  it('should evaluate arithmetic', () => {
    expect((run('1 + 2 * 3') as XNumber).value).toBe(7);
    expect((run('(1 + 2) * 3') as XNumber).value).toBe(9);
  });

  it('should evaluate comparisons and logic', () => {
    expect((run('5 > 3') as XBoolean).value).toBe(true);
    expect((run('5 == 5') as XBoolean).value).toBe(true);
    expect((run('true && false') as XBoolean).value).toBe(false);
    expect((run('!true') as XBoolean).value).toBe(false);
  });

  it('should evaluate string concat', () => {
    expect((run('"a" + "b"') as XString).value).toBe('ab');
  });

  it('should work with variables', () => {
    expect((run('let x = 42\nx') as XNumber).value).toBe(42);
  });

  it('should evaluate if-else', () => {
    expect((run('let x = 0\nif 5 > 3 {\n  x = 100\n}\nx') as XNumber).value).toBe(100);
  });

  it('should evaluate while loop', () => {
    expect((run('let x = 0\nwhile x < 5 {\n  x = x + 1\n}\nx') as XNumber).value).toBe(5);
  });

  it('should evaluate for-in with range', () => {
    expect((run('let s = 0\nfor i in 1..5 {\n  s = s + i\n}\ns') as XNumber).value).toBe(15);
  });

  it('should evaluate function call', () => {
    expect((run('function add(a, b) {\n  return a + b\n}\nadd(3, 4)') as XNumber).value).toBe(7);
  });

  it('should evaluate list and object', () => {
    const list = run('[1, 2, 3]') as XList;
    expect(list.elements).toHaveLength(3);
    const obj = run('{ a: 1, b: "x" }') as XObject;
    expect(obj.properties.size).toBe(2);
  });

  it('should evaluate member access', () => {
    expect((run('let o = { n: "J" }\no.n') as XString).value).toBe('J');
  });

  it('should evaluate math builtins', () => {
    expect((run('math.abs(-42)') as XNumber).value).toBe(42);
  });
});
```

- [ ] **Step 3: 运行测试**

```bash
npx vitest run tests/interpreter/interpreter.test.ts
```

Expected: 所有测试 PASS

- [ ] **Step 4: 运行全部测试确认无回归**

```bash
npx vitest run
```

Expected: 所有测试 PASS

- [ ] **Step 5: Commit**

```bash
git add src/compiler/codegen/ tests/interpreter/
git commit -m "feat: implement AST interpreter with full language feature support"
```

---

### Task 7: CLI工具链

**Files:**
- Create: `src/utils/logger.ts`
- Create: `src/utils/config.ts`
- Create: `src/cli/index.ts`
- Create: `src/cli/commands/run.ts`
- Create: `src/cli/commands/compile.ts`
- Create: `src/cli/commands/init.ts`
- Create: `src/cli/commands/repl.ts`
- Create: `src/index.ts`

- [ ] **Step 1: 创建日志工具 `src/utils/logger.ts`**

```typescript
export const logger = {
  info(msg: string): void { process.stdout.write(`\x1b[36m[INFO]\x1b[0m ${msg}\n`); },
  warn(msg: string): void { process.stderr.write(`\x1b[33m[WARN]\x1b[0m ${msg}\n`); },
  error(msg: string): void { process.stderr.write(`\x1b[31m[ERROR]\x1b[0m ${msg}\n`); },
  success(msg: string): void { process.stdout.write(`\x1b[32m${msg}\x1b[0m\n`); },
};
```

- [ ] **Step 2: 创建配置工具 `src/utils/config.ts`**

```typescript
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

export interface XCodeConfig {
  name: string;
  version: string;
  main: string;
  dependencies: Record<string, string>;
}

export function loadConfig(cwd: string): XCodeConfig | null {
  const configPath = resolve(cwd, 'xcode.config.json');
  if (!existsSync(configPath)) return null;
  try { return JSON.parse(readFileSync(configPath, 'utf-8')) as XCodeConfig; }
  catch { return null; }
}

export function getDefaultConfig(name: string): XCodeConfig {
  return { name, version: '0.1.0', main: 'main.xc', dependencies: {} };
}
```

- [ ] **Step 3: 创建init命令 `src/cli/commands/init.ts`**

```typescript
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { getDefaultConfig } from '../../utils/config';
import { logger } from '../../utils/logger';

export function initProject(name: string, cwd: string): void {
  const projectDir = join(cwd, name);
  mkdirSync(projectDir, { recursive: true });
  mkdirSync(join(projectDir, 'src'), { recursive: true });

  writeFileSync(join(projectDir, 'xcode.config.json'), JSON.stringify(getDefaultConfig(name), null, 2), 'utf-8');

  const mainContent = [
    'print("Hello, XCODE!")',
    '',
    'let name = "XCODE User"',
    'print("Welcome, " + name + "!")',
    '',
  ].join('\n');

  writeFileSync(join(projectDir, 'src', 'main.xc'), mainContent, 'utf-8');
  logger.success(`Project "${name}" created successfully!`);
  logger.info(`  cd ${name}`);
  logger.info('  xcode run src/main.xc');
}
```

- [ ] **Step 4: 创建compile命令 `src/cli/commands/compile.ts`**

```typescript
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { logger } from '../../utils/logger';
import { Tokenizer } from '../../compiler/lexer/tokenizer';
import { Parser } from '../../compiler/parser/parser';

export function compileFile(filePath: string, cwd: string): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');
    const tokens = new Tokenizer(source).tokenize();
    new Parser(source).parse();
    logger.info(`Compiling: ${filePath}`);
    logger.success('Compilation successful!');
  } catch (err) {
    logger.error(`Compilation failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
```

- [ ] **Step 5: 创建run命令 `src/cli/commands/run.ts`**

```typescript
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { logger } from '../../utils/logger';
import { Interpreter } from '../../compiler/codegen/interpreter';

export function runFile(filePath: string, cwd: string): void {
  const fullPath = resolve(cwd, filePath);
  if (!existsSync(fullPath)) { logger.error(`File not found: ${filePath}`); process.exit(1); }
  try {
    const source = readFileSync(fullPath, 'utf-8');
    new Interpreter(source).interpret();
  } catch (err) {
    logger.error(`Runtime error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
```

- [ ] **Step 6: 创建REPL命令 `src/cli/commands/repl.ts`**

```typescript
import * as readline from 'readline';
import { Interpreter } from '../../compiler/codegen/interpreter';
import { logger } from '../../utils/logger';
import { RuntimeValue, XNumber, XString, XBoolean, XNull, XList, XObject, ValueType } from '../../runtime/values';

function show(val: RuntimeValue): string {
  switch (val.type) {
    case ValueType.NUMBER: return String((val as XNumber).value);
    case ValueType.STRING: return `"${(val as XString).value}"`;
    case ValueType.BOOLEAN: return String((val as XBoolean).value);
    case ValueType.NULL: return 'null';
    case ValueType.LIST: return `[${(val as XList).elements.map(show).join(', ')}]`;
    case ValueType.OBJECT: {
      const entries: string[] = [];
      (val as XObject).properties.forEach((v, k) => entries.push(`${k}: ${show(v)}`));
      return `{ ${entries.join(', ')} }`;
    }
    default: return String(val);
  }
}

export function startRepl(): void {
  logger.success('XCODE Interactive Shell v0.1.0');
  logger.info('Type .exit to quit, .help for help\n');

  const rl = readline.createInterface({
    input: process.stdin, output: process.stdout,
    prompt: '\x1b[32m>\x1b[0m ',
  });
  rl.prompt();

  rl.on('line', (line: string) => {
    const trimmed = line.trim();
    if (trimmed === '.exit' || trimmed === '.quit') { rl.close(); return; }
    if (trimmed === '.help') {
      logger.info('.exit/.quit - Exit | .help - Help | <expr> - Evaluate');
      rl.prompt(); return;
    }
    if (trimmed === '') { rl.prompt(); return; }
    try {
      const result = new Interpreter(trimmed).interpret();
      process.stdout.write(`\x1b[35m${show(result)}\x1b[0m\n`);
    } catch (err) { logger.error(String(err)); }
    rl.prompt();
  });

  rl.on('close', () => { process.stdout.write('Goodbye!\n'); process.exit(0); });
}
```

- [ ] **Step 7: 创建CLI注册 `src/cli/index.ts`**

```typescript
import { Command } from 'commander';
import { initProject } from './commands/init';
import { compileFile } from './commands/compile';
import { runFile } from './commands/run';
import { startRepl } from './commands/repl';

export function createCLI(): Command {
  const program = new Command();
  program.name('xcode').description('XCODE Programming Language').version('0.1.0');
  program.command('init <name>').description('Create a new XCODE project')
    .action((name: string) => initProject(name, process.cwd()));
  program.command('compile <file>').description('Compile an XCODE source file')
    .action((file: string) => compileFile(file, process.cwd()));
  program.command('run <file>').description('Run an XCODE source file')
    .action((file: string) => runFile(file, process.cwd()));
  program.command('repl').description('Start interactive REPL shell')
    .action(() => startRepl());
  return program;
}
```

- [ ] **Step 8: 创建主入口 `src/index.ts`**

```typescript
import { createCLI } from './cli/index';

async function main(): Promise<void> {
  const program = createCLI();
  await program.parseAsync(process.argv);
}

main().catch((err) => { console.error('Fatal error:', err); process.exit(1); });
```

- [ ] **Step 9: 构建CLI并验证**

```bash
npm run build
node dist/index.js --help
```

Expected: 显示帮助信息，包含 init/compile/run/repl 命令

- [ ] **Step 10: 创建示例程序**

创建 `examples/hello.xc`:
```
let name = "XCODE"
print("Hello, " + name + "!")
print("Version: 0.1.0")
```

创建 `examples/fibonacci.xc`:
```
function fib(n) {
  if n <= 1 {
    return n
  }
  return fib(n - 1) + fib(n - 2)
}
print("fib(10) = " + string.upper("result"))
let result = fib(10)
print(string.trim(" " + "10" + " ") + "th fibonacci: " + string.trim(" " + "55" + " "))
```

- [ ] **Step 11: 最终验证**

```bash
npm run build
node dist/index.js --help
npx vitest run
npx tsc --noEmit
```

Expected: 构建成功，CLI可用，所有测试通过，无类型错误

- [ ] **Step 12: Commit**

```bash
git add src/index.ts src/cli/ src/utils/ examples/ -A
git add .
git commit -m "feat: complete CLI toolchain and example programs"
```

---

## Phase 2+: 后续扩展计划

### Phase 3: 高级语言特性
- 类型注解系统 (`let x: Number = 42`)
- 类与面向对象 (`class Person { ... }`)
- 模块导入系统 (`import "math"`)
- 模式匹配 (`match value { ... }`)

### Phase 4: 包管理器
- `xcode install <package>` 命令
- `xcode publish` 命令
- 包注册表 (xcode-registry)
- 依赖版本解析

### Phase 5: 高级编译器特性
- 代码优化器（常量折叠、死代码消除）
- 字节码编译器
- JIT编译器
- 性能分析器 (Profiler)

### Phase 6: 开发者体验
- VS Code 语法高亮扩展
- VS Code 智能提示扩展
- 可视化编程 (Blockly风格)
- 在线 Playground

---

## 验证清单

1. ✅ Tokenizer : 正确处理关键字、运算符、字面量、注释、位置追踪
2. ✅ Parser : 递归下降解析，支持完整语法
3. ✅ AST : 完整的抽象语法树节点定义
4. ✅ Runtime Values : 数字、字符串、布尔、null、列表、对象、函数
5. ✅ Environment : 作用域链，变量定义/查找/赋值
6. ✅ Builtins : IO、数学、字符串、列表、时间、JSON、系统
7. ✅ Interpreter : 完整的AST解释执行器
8. ✅ CLI : init、compile、run、repl 命令
9. ✅ 测试覆盖 : 词法分析、语法分析、解释执行、内置函数
10. ✅ 构建产物 : `npm run build` → `dist/index.js`
</parameter>
<parameter name="file_path" string="true">e:\code\XCODE\docs\superpowers\plans\2026-05-27-xcode-language.md</parameter>
</｜DSML｜inv