import YAML from 'yaml';
import type { RawFrontmatterMeta, ValidationDiagnostic } from './types.js';

export interface FrontmatterExtraction {
  data: Record<string, unknown>;
  body: string;
  meta: RawFrontmatterMeta;
  diagnostics: ValidationDiagnostic[];
}

export function detectEol(content: string): '\n' | '\r\n' {
  return content.includes('\r\n') ? '\r\n' : '\n';
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, idx) => deepEqual(item, b[idx]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => key in b && deepEqual(a[key], b[key]));
  }
  return false;
}

function splitLinesWithEol(text: string): string[] {
  const lines: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') {
      lines.push(text.slice(start, i + 1));
      start = i + 1;
    }
  }
  if (start < text.length) {
    lines.push(text.slice(start));
  }
  return lines;
}

function stripEol(line: string): string {
  return line.replace(/\r?\n$/, '');
}

function parseScalarFallback(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((part) => {
      const item = part.trim();
      if (
        (item.startsWith('"') && item.endsWith('"') && item.length >= 2) ||
        (item.startsWith("'") && item.endsWith("'") && item.length >= 2)
      ) {
        return item.slice(1, -1);
      }
      return item;
    });
  }
  return trimmed;
}

function parseLineByLineFallback(rawYaml: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = rawYaml.split(/\r?\n/);

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      i++;
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z_][A-Za-z0-9_-]*)\s*:\s*(.*)$/);
    if (!kvMatch) {
      i++;
      continue;
    }

    const key = kvMatch[1];
    const valuePart = kvMatch[2] ?? '';
    if (!key) {
      i++;
      continue;
    }

    if (valuePart.trim() === '') {
      const listItems: string[] = [];
      let j = i + 1;
      while (j < lines.length) {
        const nextLine = lines[j] ?? '';
        const listMatch = nextLine.match(/^\s+-\s+(.*)$/);
        if (listMatch) {
          const parsed = parseScalarFallback(listMatch[1] ?? '');
          listItems.push(String(parsed));
          j++;
        } else if (nextLine.trim() === '' || nextLine.trim().startsWith('#')) {
          break;
        } else {
          break;
        }
      }
      if (listItems.length > 0) {
        result[key] = listItems;
        i = j;
        continue;
      }
    }

    result[key] = parseScalarFallback(valuePart);
    i++;
  }

  return result;
}

function parseYamlWithFallback(
  rawYaml: string,
  diagnostics: ValidationDiagnostic[],
): Record<string, unknown> {
  if (rawYaml.trim() === '') {
    return {};
  }

  const doc = YAML.parseDocument(rawYaml, { prettyErrors: true });

  if (doc.errors.length > 0) {
    for (const err of doc.errors) {
      const lineOffset = err.linePos?.[0]?.line;
      const line = lineOffset !== undefined ? lineOffset + 1 : undefined;
      diagnostics.push({
        severity: 'error',
        code: 'FRONTMATTER_PARSE_ERROR',
        message: `Malformed YAML frontmatter: ${err.message}`,
        ...(line !== undefined ? { line } : {}),
      });
    }

    const recovered: Record<string, unknown> = {};
    try {
      const partial = doc.toJS();
      if (isPlainObject(partial)) {
        for (const [k, v] of Object.entries(partial)) {
          if (v !== undefined && v !== null) {
            recovered[k] = v;
          }
        }
      }
    } catch {
      // Ignore conversion errors and rely on line-by-line fallback.
    }

    const fallback = parseLineByLineFallback(rawYaml);
    for (const [k, v] of Object.entries(fallback)) {
      if (!(k in recovered)) {
        recovered[k] = v;
      }
    }
    return recovered;
  }

  const jsValue = doc.toJS();
  if (jsValue === null || jsValue === undefined) {
    return {};
  }
  if (!isPlainObject(jsValue)) {
    diagnostics.push({
      severity: 'error',
      code: 'FRONTMATTER_NOT_OBJECT',
      message: 'YAML frontmatter must be a mapping (key-value object).',
      line: 2,
    });
    return {};
  }

  return jsValue;
}

export function extractFrontmatter(content: string): FrontmatterExtraction {
  const eol = detectEol(content);
  const diagnostics: ValidationDiagnostic[] = [];
  const lines = splitLinesWithEol(content);

  if (lines.length === 0) {
    return {
      data: {},
      body: content,
      meta: { hasFrontmatter: false, eol },
      diagnostics,
    };
  }

  const firstLine = stripEol(lines[0] ?? '');
  if (!/^---[ \t]*$/.test(firstLine)) {
    return {
      data: {},
      body: content,
      meta: { hasFrontmatter: false, eol },
      diagnostics,
    };
  }

  let closingIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    const bare = stripEol(lines[i] ?? '');
    if (/^(?:---|\.\.\.)[ \t]*$/.test(bare)) {
      closingIdx = i;
      break;
    }
  }

  if (closingIdx === -1) {
    diagnostics.push({
      severity: 'error',
      code: 'FRONTMATTER_UNCLOSED',
      message: 'Frontmatter block is missing a closing "---" delimiter.',
      line: 1,
    });

    // Recover by scanning until a markdown heading or blank line followed by non-YAML content.
    let splitIdx = lines.length;
    for (let i = 1; i < lines.length; i++) {
      const bare = stripEol(lines[i] ?? '');
      if (/^#{1,6}\s+/.test(bare)) {
        splitIdx = i;
        break;
      }
      if (bare.trim() === '' && i + 1 < lines.length) {
        const nextBare = stripEol(lines[i + 1] ?? '');
        const looksLikeYaml =
          /^[A-Za-z_][A-Za-z0-9_-]*\s*:/.test(nextBare) ||
          /^\s*-\s+/.test(nextBare) ||
          /^\s*#/.test(nextBare) ||
          nextBare.trim() === '';
        if (!looksLikeYaml) {
          splitIdx = i + 1;
          break;
        }
      }
    }

    const rawSlice = lines.slice(1, splitIdx).join('');
    const rawYaml = rawSlice.replace(/\r?\n$/, '');
    const body = lines.slice(splitIdx).join('');
    const data = parseYamlWithFallback(rawYaml, diagnostics);

    return {
      data,
      body,
      meta: { rawYaml, hasFrontmatter: true, eol },
      diagnostics,
    };
  }

  const rawSlice = lines.slice(1, closingIdx).join('');
  const rawYaml = rawSlice.replace(/\r?\n$/, '');
  const body = lines.slice(closingIdx + 1).join('');
  const data = parseYamlWithFallback(rawYaml, diagnostics);

  return {
    data,
    body,
    meta: { rawYaml, hasFrontmatter: true, eol },
    diagnostics,
  };
}

export function serializeFrontmatter(
  knownFields: Record<string, unknown>,
  extraFields: Record<string, unknown>,
  meta: RawFrontmatterMeta,
  keyOrder: readonly string[],
): string {
  const eol = meta.eol;
  const combined: Record<string, unknown> = {};

  for (const key of keyOrder) {
    if (key in knownFields) {
      combined[key] = knownFields[key];
    }
  }
  for (const [key, value] of Object.entries(knownFields)) {
    if (!(key in combined)) {
      combined[key] = value;
    }
  }
  for (const [key, value] of Object.entries(extraFields)) {
    if (!(key in combined)) {
      combined[key] = value;
    }
  }

  if (meta.rawYaml !== undefined) {
    if (meta.rawYaml === '' && Object.keys(combined).length === 0) {
      return `---${eol}---${eol}`;
    }

    if (meta.rawYaml.trim() !== '') {
      const doc = YAML.parseDocument(meta.rawYaml, { prettyErrors: false });
      if (doc.errors.length === 0 && YAML.isMap(doc.contents)) {
        const existingJs = doc.toJS();
        const existingObj = isPlainObject(existingJs) ? existingJs : {};

        let modified = false;
        for (const [key, nextVal] of Object.entries(combined)) {
          if (!(key in existingObj) || !deepEqual(existingObj[key], nextVal)) {
            doc.set(key, nextVal);
            modified = true;
          }
        }

        const serialized = modified
          ? doc.toString({ lineWidth: 0 }).replace(/\r?\n$/, '').replace(/\r?\n/g, eol)
          : meta.rawYaml;

        return `---${eol}${serialized}${eol}---${eol}`;
      }
    }
  }

  if (Object.keys(combined).length === 0) {
    return `---${eol}---${eol}`;
  }

  const yamlStr = YAML.stringify(combined, { lineWidth: 0 })
    .replace(/\r?\n$/, '')
    .replace(/\r?\n/g, eol);

  return `---${eol}${yamlStr}${eol}---${eol}`;
}

export function splitKnownAndExtra(
  data: Record<string, unknown>,
  knownKeys: readonly string[],
): { known: Record<string, unknown>; extra: Record<string, unknown> } {
  const knownSet = new Set(knownKeys);
  const known: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (knownSet.has(key)) {
      known[key] = value;
    } else {
      extra[key] = value;
    }
  }

  return { known, extra };
}
