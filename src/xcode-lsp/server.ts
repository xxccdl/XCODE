import {
  createConnection,
  TextDocuments,
  ProposedFeatures,
  InitializeParams,
  CompletionItem,
  CompletionItemKind,
  Hover,
  TextDocumentPositionParams,
  TextDocumentSyncKind,
} from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';

// ── Completion data ──────────────────────────────────────────────────────────

export const KEYWORDS = [
  'let', 'function', 'if', 'else', 'while', 'for', 'in',
  'return', 'class', 'new', 'this', 'import', 'from', 'export',
  'true', 'false', 'null',
];

export const TYPES = ['Number', 'String', 'Boolean', 'List', 'Null', 'Any'];

export const BUILTINS = [
  'print', 'input',
  'math.abs', 'math.round', 'math.random', 'math.sqrt',
  'string.length', 'string.upper', 'string.lower', 'string.trim',
  'string.split', 'string.join', 'string.replace',
  'list.length', 'list.push', 'list.pop', 'list.sort', 'list.reverse',
  'time.now', 'json.parse', 'json.stringify', 'system.exit',
];

// ── Hover documentation ──────────────────────────────────────────────────────

export const HOVER_TEXTS: Record<string, string> = {
  'print':   '**print(...args)**\n\nOutput values to the console.',
  'let':     '**let** name **=** value\n\nDeclare a variable.',
  'function':'**function** name(params) **{** body **}**\n\nDefine a function.',
  'if':      '**if** condition **{** body **}**\n\nConditional execution.',
  'while':   '**while** condition **{** body **}**\n\nLoop while condition is true.',
  'for':     '**for** var **in** range_or_list **{** body **}**\n\nIteration loop.',
  'class':   '**class** Name **{** properties... methods... **}**\n\nDefine a class.',
  'import':  '**import** module\n\nImport a module.',
  'math':    'Built-in math module (abs, round, random, sqrt, sin, cos, etc.)',
  'string':  'Built-in string module (length, upper, lower, split, join, etc.)',
  'list':    'Built-in list module (length, push, pop, sort, reverse, etc.)',
  'time':    'Built-in time module (now, formatDate)',
  'json':    'Built-in JSON module (parse, stringify)',
  'system':  'Built-in system module (exit)',
};

// ── Handlers (exported for testing) ──────────────────────────────────────────

export function getCompletionItems(): CompletionItem[] {
  const items: CompletionItem[] = [];

  for (const kw of KEYWORDS) {
    items.push({ label: kw, kind: CompletionItemKind.Keyword, detail: 'XCODE keyword' });
  }
  for (const t of TYPES) {
    items.push({ label: t, kind: CompletionItemKind.TypeParameter, detail: 'XCODE type' });
  }
  for (const b of BUILTINS) {
    items.push({ label: b, kind: CompletionItemKind.Function, detail: 'XCODE builtin', insertText: b });
  }

  return items;
}

export function getHover(doc: TextDocument, position: { line: number; character: number }): Hover | null {
  const text = doc.getText();
  const offset = doc.offsetAt(position);

  const before = text.substring(0, offset);
  const match = before.match(/(\w+\.?\w*)$/);
  if (!match) return null;

  const word = match[1];
  if (HOVER_TEXTS[word]) {
    return { contents: { kind: 'markdown', value: HOVER_TEXTS[word] } };
  }

  return null;
}

// ── LSP connection (only when run as server) ─────────────────────────────────

export function startServer(): void {
  const connection = createConnection(ProposedFeatures.all);
  const documents = new TextDocuments(TextDocument);

  connection.onInitialize((_params: InitializeParams) => {
    return {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        completionProvider: { resolveProvider: true, triggerCharacters: ['.'] },
        hoverProvider: true,
      },
    };
  });

  connection.onCompletion((_params: TextDocumentPositionParams): CompletionItem[] => {
    return getCompletionItems();
  });

  connection.onHover((params: TextDocumentPositionParams): Hover | null => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    return getHover(doc, params.position);
  });

  documents.listen(connection);
  connection.listen();
}
