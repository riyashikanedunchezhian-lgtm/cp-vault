import type { CodeLanguage } from '@/types';

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  cpp: new Set([
    'auto', 'bool', 'break', 'case', 'char', 'class', 'const', 'continue', 'default', 'do',
    'double', 'else', 'enum', 'explicit', 'false', 'float', 'for', 'if', 'include', 'int',
    'long', 'namespace', 'new', 'nullptr', 'private', 'public', 'return', 'short', 'signed',
    'sizeof', 'static', 'struct', 'switch', 'template', 'this', 'true', 'typedef', 'typename',
    'unsigned', 'using', 'virtual', 'void', 'while',
  ]),
  python: new Set([
    'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
    'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global', 'if', 'import',
    'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'True',
    'try', 'while', 'with', 'yield',
  ]),
  java: new Set([
    'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'continue',
    'default', 'do', 'double', 'else', 'enum', 'extends', 'false', 'final', 'finally', 'float',
    'for', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'new',
    'null', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'super',
    'switch', 'this', 'throw', 'throws', 'true', 'try', 'void', 'while',
  ]),
  javascript: new Set([
    'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default',
    'delete', 'do', 'else', 'export', 'extends', 'false', 'finally', 'for', 'from', 'function',
    'if', 'import', 'in', 'instanceof', 'let', 'new', 'null', 'of', 'return', 'static', 'super',
    'switch', 'this', 'throw', 'true', 'try', 'typeof', 'undefined', 'var', 'void', 'while',
  ]),
};

const TYPES = new Set([
  'vector', 'string', 'map', 'unordered_map', 'set', 'unordered_set', 'pair', 'queue', 'stack',
  'priority_queue', 'deque', 'List', 'Map', 'Set', 'HashMap', 'HashSet', 'ArrayList', 'String',
  'Integer', 'Long', 'Boolean', 'dict', 'list', 'tuple', 'Array', 'Object', 'Promise',
]);

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Lightweight, safe, zero-dependency syntax highlighter for C++, Python, Java, and JavaScript.
 * Escapes all input before wrapping recognized tokens in styled spans.
 */
export function highlightCode(code: string, language: CodeLanguage): string {
  const kw = KEYWORDS[language];
  const lines = code.split('\n');

  return lines
    .map((line) => {
      // Single-line comment fast check
      const commentIdx = language === 'python' ? line.indexOf('#') : line.indexOf('//');
      let codePart = line;
      let commentPart = '';
      if (commentIdx >= 0) {
        // Basic check to avoid splitting inside quotes
        const before = line.slice(0, commentIdx);
        const dq = (before.match(/"/g) || []).length;
        const sq = (before.match(/'/g) || []).length;
        if (dq % 2 === 0 && sq % 2 === 0) {
          codePart = before;
          commentPart = line.slice(commentIdx);
        }
      }

      const escaped = escapeHtml(codePart);
      const tokenRegex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
      const highlighted = escaped.replace(tokenRegex, (tok) => {
        if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('&quot;')) {
          return `<span class="code-str">${tok}</span>`;
        }
        if (/^\d/.test(tok)) {
          return `<span class="code-num">${tok}</span>`;
        }
        if (kw.has(tok)) {
          return `<span class="code-kw">${tok}</span>`;
        }
        if (TYPES.has(tok)) {
          return `<span class="code-type">${tok}</span>`;
        }
        return tok;
      });

      return commentPart
        ? `${highlighted}<span class="code-cmt">${escapeHtml(commentPart)}</span>`
        : highlighted;
    })
    .join('\n');
}
