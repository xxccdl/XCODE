import { describe, it, expect } from 'vitest';
import {
  KEYWORDS,
  TYPES,
  BUILTINS,
  HOVER_TEXTS,
  getCompletionItems,
  getHover,
} from '../../src/xcode-lsp/server.js';
import { TextDocument } from 'vscode-languageserver-textdocument';

describe('XCODE LSP Server', () => {
  // ── Module exports ──────────────────────────────────────────────────────

  it('should export KEYWORDS, TYPES, BUILTINS constants', () => {
    expect(Array.isArray(KEYWORDS)).toBe(true);
    expect(Array.isArray(TYPES)).toBe(true);
    expect(Array.isArray(BUILTINS)).toBe(true);

    expect(KEYWORDS.length).toBeGreaterThan(0);
    expect(TYPES.length).toBeGreaterThan(0);
    expect(BUILTINS.length).toBeGreaterThan(0);
  });

  it('should contain expected keywords', () => {
    const required = ['let', 'function', 'if', 'else', 'while', 'for', 'return', 'class', 'true', 'false', 'null'];
    for (const kw of required) {
      expect(KEYWORDS).toContain(kw);
    }
  });

  it('should contain expected builtins', () => {
    const required = ['print', 'math.abs', 'string.length', 'list.push', 'json.parse', 'system.exit'];
    for (const b of required) {
      expect(BUILTINS).toContain(b);
    }
  });

  // ── Completion ──────────────────────────────────────────────────────────

  describe('getCompletionItems()', () => {
    it('should return keyword completions', () => {
      const items = getCompletionItems();
      const keywords = items.filter(i => i.kind === 14); // CompletionItemKind.Keyword
      const labels = keywords.map(i => i.label);
      expect(labels).toContain('let');
      expect(labels).toContain('function');
      expect(labels).toContain('if');
      expect(labels).toContain('class');
      expect(labels).toContain('return');
    });

    it('should return type completions', () => {
      const items = getCompletionItems();
      const types = items.filter(i => i.kind === 25); // CompletionItemKind.TypeParameter
      const labels = types.map(i => i.label);
      expect(labels).toContain('Number');
      expect(labels).toContain('String');
      expect(labels).toContain('Boolean');
      expect(labels).toContain('List');
    });

    it('should return builtin function completions', () => {
      const items = getCompletionItems();
      const builtins = items.filter(i => i.kind === 3); // CompletionItemKind.Function
      const labels = builtins.map(i => i.label);
      expect(labels).toContain('print');
      expect(labels).toContain('math.abs');
      expect(labels).toContain('string.length');
      expect(labels).toContain('list.sort');
      expect(labels).toContain('json.stringify');
    });

    it('should have correct item count', () => {
      const items = getCompletionItems();
      expect(items.length).toBe(KEYWORDS.length + TYPES.length + BUILTINS.length);
    });
  });

  // ── Hover ───────────────────────────────────────────────────────────────

  describe('getHover()', () => {
    it('should return hover for known keyword', () => {
      const doc = TextDocument.create('file:///test.xc', 'xcode', 1, 'let x = 1');
      const hover = getHover(doc, { line: 0, character: 3 }); // cursor on "let"
      expect(hover).not.toBeNull();
      expect(hover!.contents).toBeDefined();
    });

    it('should return hover for builtin', () => {
      const doc = TextDocument.create('file:///test.xc', 'xcode', 1, 'print("hello")');
      const hover = getHover(doc, { line: 0, character: 5 }); // cursor at end of "print"
      expect(hover).not.toBeNull();
    });

    it('should return null for unknown word', () => {
      const doc = TextDocument.create('file:///test.xc', 'xcode', 1, 'foobar');
      const hover = getHover(doc, { line: 0, character: 3 });
      expect(hover).toBeNull();
    });

    it('should return hover for module name', () => {
      const doc = TextDocument.create('file:///test.xc', 'xcode', 1, 'math.abs(-5)');
      const hover = getHover(doc, { line: 0, character: 4 }); // cursor at end of "math"
      expect(hover).not.toBeNull();
      const contents = hover!.contents as { kind: string; value: string };
      expect(contents.kind).toBe('markdown');
      expect(contents.value).toContain('math');
    });

    it('should have hover texts for all exported entries', () => {
      // Verify HOVER_TEXTS covers important items
      expect(HOVER_TEXTS['print']).toBeDefined();
      expect(HOVER_TEXTS['let']).toBeDefined();
      expect(HOVER_TEXTS['function']).toBeDefined();
      expect(HOVER_TEXTS['if']).toBeDefined();
      expect(HOVER_TEXTS['while']).toBeDefined();
      expect(HOVER_TEXTS['for']).toBeDefined();
      expect(HOVER_TEXTS['class']).toBeDefined();
      expect(HOVER_TEXTS['import']).toBeDefined();
      expect(HOVER_TEXTS['math']).toBeDefined();
      expect(HOVER_TEXTS['string']).toBeDefined();
      expect(HOVER_TEXTS['list']).toBeDefined();
      expect(HOVER_TEXTS['time']).toBeDefined();
      expect(HOVER_TEXTS['json']).toBeDefined();
      expect(HOVER_TEXTS['system']).toBeDefined();
    });
  });
});
