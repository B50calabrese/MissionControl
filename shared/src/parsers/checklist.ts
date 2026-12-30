import { extractFrontmatter, serializeFrontmatter } from '../frontmatter.js';
import type {
  ChecklistBlock,
  ChecklistDocument,
  ChecklistItem,
  ChecklistKind,
  NewChecklistItem,
  ParseResult,
} from '../types.js';
import { hasErrors } from './validation.js';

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

function updateFenceState(
  line: string,
  fence: { char: string; length: number } | null,
): { char: string; length: number } | null {
  const bare = line.replace(/\r?\n$/, '');
  if (fence === null) {
    const openMatch = bare.match(/^ {0,3}(`{3,}|~{3,})/);
    if (openMatch && openMatch[1]) {
      const marker = openMatch[1];
      return { char: marker[0] ?? '`', length: marker.length };
    }
    return null;
  }

  const closeRegex = new RegExp(`^ {0,3}${fence.char}{${fence.length},}[ \\t]*$`);
  if (closeRegex.test(bare)) {
    return null;
  }
  return fence;
}

function extractLeadingTags(rawRest: string): { tags: string[]; text: string } {
  const tags: string[] = [];
  let rest = rawRest;
  while (true) {
    const match = rest.match(/^\[([^\]]+)\]\s*/);
    if (!match || !match[1]) break;
    tags.push(match[1].trim());
    rest = rest.slice(match[0].length);
  }
  return { tags, text: rest.trim() };
}

function stringArraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

function leadingIndentLength(line: string): number {
  const bare = line.replace(/\r?\n$/, '');
  const match = bare.match(/^(\s*)/);
  return match?.[1]?.length ?? 0;
}

function stripBaseIndent(rawNoteLines: readonly string[], parentIndentLen: number): string[] {
  const nonEmpty = rawNoteLines.filter((line) => line.trim().length > 0);
  let stripLen = parentIndentLen + 2;
  if (nonEmpty.length > 0) {
    stripLen = Math.min(...nonEmpty.map((line) => leadingIndentLength(line)));
  }
  return rawNoteLines.map((line) => {
    const bare = line.replace(/\r?\n$/, '');
    if (bare.trim().length === 0) return '';
    return bare.slice(Math.min(stripLen, bare.length));
  });
}

function formatChecklistItem(
  item: ChecklistItem,
  eol: '\n' | '\r\n',
  trailingEol: boolean,
): string {
  const indent = item._raw?.indent ?? '';
  const marker = item._raw?.marker ?? '-';
  const checkbox = item.checked ? 'x' : ' ';
  const tagPrefix =
    item.tags.length > 0 ? item.tags.map((tag) => `[${tag}]`).join(' ') : '';
  const separator = tagPrefix && item.text ? ' ' : '';
  const bodyPart = `${tagPrefix}${separator}${item.text}`;
  const headerCore = bodyPart
    ? `${indent}${marker} [${checkbox}] ${bodyPart}`
    : `${indent}${marker} [${checkbox}]`;

  const lines: string[] = [headerCore];
  for (const note of item.notes) {
    if (note === '') {
      lines.push('');
    } else {
      lines.push(`${indent}  ${note}`);
    }
  }

  return lines.join(eol) + (trailingEol ? eol : '');
}

function countLines(text: string): number {
  if (!text) return 0;
  const matches = text.match(/\n/g);
  return matches ? matches.length : 0;
}

export function parseChecklist(
  content: string,
  kind: ChecklistKind,
): ParseResult<ChecklistDocument> {
  const { data, body, meta, diagnostics } = extractFrontmatter(content);
  const lines = splitLinesWithEol(body);
  const lineOffset = meta.hasFrontmatter ? countLines(content.slice(0, content.length - body.length)) : 0;

  const items: ChecklistItem[] = [];
  const blocks: ChecklistBlock[] = [];
  let rawBuffer: string[] = [];
  let currentSection: string | undefined;
  let fence: { char: string; length: number } | null = null;

  const flushRaw = (): void => {
    if (rawBuffer.length > 0) {
      blocks.push({ type: 'raw', content: rawBuffer.join('') });
      rawBuffer = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const wasInFence = fence !== null;
    const nextFence = updateFenceState(line, fence);
    const isFenceLine = wasInFence || nextFence !== null;
    fence = nextFence;

    if (!isFenceLine) {
      const headingMatch = line.match(/^##[ \t]+(.+?)[ \t]*(\r?\n|$)/);
      if (headingMatch && headingMatch[1]) {
        currentSection = headingMatch[1].trim();
        rawBuffer.push(line);
        i++;
        continue;
      }

      const bare = line.replace(/\r?\n$/, '');
      const checkboxMatch = bare.match(/^(\s*)([-*+])\s+\[([ xX])\]\s*(.*)$/);
      if (checkboxMatch) {
        flushRaw();

        const indent = checkboxMatch[1] ?? '';
        const marker = checkboxMatch[2] ?? '-';
        const checkedChar = checkboxMatch[3] ?? ' ';
        const rest = checkboxMatch[4] ?? '';
        const checked = checkedChar.toLowerCase() === 'x';
        const { tags, text } = extractLeadingTags(rest);
        const itemLine = lineOffset + i + 1;

        const blockLines: string[] = [line];
        const rawNoteLines: string[] = [];
        let j = i + 1;

        while (j < lines.length) {
          const candidate = lines[j] ?? '';
          const candidateBare = candidate.replace(/\r?\n$/, '');

          if (candidateBare.trim().length === 0) {
            // Look ahead to see if another indented note line belongs to this item.
            let k = j + 1;
            while (k < lines.length && (lines[k] ?? '').replace(/\r?\n$/, '').trim().length === 0) {
              k++;
            }
            if (k < lines.length && leadingIndentLength(lines[k] ?? '') > indent.length) {
              for (let m = j; m < k; m++) {
                const blankLine = lines[m] ?? '';
                blockLines.push(blankLine);
                rawNoteLines.push(blankLine);
              }
              j = k;
              continue;
            }
            break;
          }

          if (leadingIndentLength(candidate) > indent.length) {
            blockLines.push(candidate);
            rawNoteLines.push(candidate);
            j++;
            continue;
          }

          break;
        }

        const notes = stripBaseIndent(rawNoteLines, indent.length);

        if (text.length === 0) {
          diagnostics.push({
            severity: 'warning',
            code: 'EMPTY_CHECKLIST_ITEM',
            message: 'Checklist item has empty text.',
            line: itemLine,
          });
        }

        const item: ChecklistItem = {
          checked,
          tags,
          text,
          notes,
          ...(currentSection !== undefined ? { section: currentSection } : {}),
          line: itemLine,
          _raw: {
            rawBlock: blockLines.join(''),
            indent,
            marker,
            originalChecked: checked,
            originalTags: [...tags],
            originalText: text,
            originalNotes: [...notes],
          },
        };

        items.push(item);
        blocks.push({ type: 'item', item });
        i = j;
        continue;
      }
    }

    rawBuffer.push(line);
    i++;
  }

  flushRaw();

  return {
    data: {
      kind,
      ...(meta.hasFrontmatter ? { frontmatter: data } : {}),
      items,
      _blocks: blocks,
      _meta: meta,
    },
    diagnostics,
    valid: !hasErrors(diagnostics),
  };
}

export function serializeChecklist(doc: ChecklistDocument): string {
  const eol = doc._meta.eol;
  let output = '';

  if (doc._meta.hasFrontmatter) {
    output += serializeFrontmatter(doc.frontmatter ?? {}, {}, doc._meta, []);
  }

  for (const block of doc._blocks) {
    if (block.type === 'raw') {
      output += block.content;
      continue;
    }

    const { item } = block;
    const raw = item._raw;
    if (
      raw &&
      item.checked === raw.originalChecked &&
      stringArraysEqual(item.tags, raw.originalTags) &&
      item.text === raw.originalText &&
      stringArraysEqual(item.notes, raw.originalNotes)
    ) {
      output += raw.rawBlock;
    } else {
      const hadTrailingEol = raw ? /\r?\n$/.test(raw.rawBlock) : true;
      output += formatChecklistItem(item, eol, hadTrailingEol);
    }
  }

  return output;
}

export interface AppendChecklistOptions {
  section?: string;
}

function findHeadingBoundary(rawContent: string): {
  headings: Array<{ name: string; startOffset: number; endOffset: number }>;
} {
  const lines = splitLinesWithEol(rawContent);
  const headings: Array<{ name: string; startOffset: number; endOffset: number }> = [];
  let fence: { char: string; length: number } | null = null;
  let offset = 0;

  for (const line of lines) {
    const wasInFence = fence !== null;
    const nextFence = updateFenceState(line, fence);
    const isFenceLine = wasInFence || nextFence !== null;
    fence = nextFence;

    if (!isFenceLine) {
      const match = line.match(/^##[ \t]+(.+?)[ \t]*(\r?\n|$)/);
      if (match && match[1]) {
        headings.push({
          name: match[1].trim(),
          startOffset: offset,
          endOffset: offset + line.length,
        });
      }
    }
    offset += line.length;
  }

  return { headings };
}

export function appendChecklistItem(
  doc: ChecklistDocument,
  newItem: NewChecklistItem,
  options: AppendChecklistOptions = {},
): ChecklistDocument {
  const eol = doc._meta.eol;
  const targetSection = options.section?.trim().toLowerCase();

  const item: ChecklistItem = {
    checked: newItem.checked ?? false,
    tags: [...(newItem.tags ?? [])],
    text: newItem.text.trim(),
    notes: [...(newItem.notes ?? [])],
    ...(options.section !== undefined ? { section: options.section } : {}),
  };

  const blocks = [...doc._blocks];

  if (targetSection) {
    let activeSection: string | undefined;
    let inTarget = false;
    let insertIdx = -1;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      if (!block) continue;

      if (block.type === 'raw') {
        const { headings } = findHeadingBoundary(block.content);
        if (headings.length > 0) {
          for (const h of headings) {
            if (inTarget && h.name.toLowerCase() !== targetSection) {
              // Split this raw block right before the next section heading.
              const before = block.content.slice(0, h.startOffset);
              const after = block.content.slice(h.startOffset);

              const replacement: ChecklistBlock[] = [];
              if (before.trim().length === 0) {
                replacement.push({ type: 'item', item });
                replacement.push({ type: 'raw', content: before + after });
              } else {
                const normalizedBefore = before.endsWith('\n') ? before : before + eol;
                replacement.push({ type: 'raw', content: normalizedBefore });
                replacement.push({ type: 'item', item });
                replacement.push({ type: 'raw', content: eol + after });
              }

              blocks.splice(i, 1, ...replacement);
              return {
                ...doc,
                items: [...doc.items, item],
                _blocks: blocks,
              };
            }
            activeSection = h.name.toLowerCase();
            if (activeSection === targetSection) {
              inTarget = true;
              insertIdx = i + 1;
            }
          }
          if (inTarget) {
            // Ensure we insert after this raw block (heading + intro).
            insertIdx = i + 1;
          }
        } else if (inTarget) {
          insertIdx = i + 1;
        }
      } else if (inTarget) {
        insertIdx = i + 1;
      }
    }

    if (inTarget && insertIdx !== -1) {
      const prev = blocks[insertIdx - 1];
      if (prev && prev.type === 'raw' && prev.content.length > 0 && !prev.content.endsWith('\n')) {
        blocks[insertIdx - 1] = { type: 'raw', content: prev.content + eol };
      }
      blocks.splice(insertIdx, 0, { type: 'item', item });
      return {
        ...doc,
        items: [...doc.items, item],
        _blocks: blocks,
      };
    }
  }

  // Append at end of document.
  const lastBlock = blocks[blocks.length - 1];
  if (lastBlock) {
    if (lastBlock.type === 'raw' && lastBlock.content.length > 0 && !lastBlock.content.endsWith('\n')) {
      blocks[blocks.length - 1] = { type: 'raw', content: lastBlock.content + eol };
    } else if (lastBlock.type === 'item' && lastBlock.item._raw && !lastBlock.item._raw.rawBlock.endsWith('\n')) {
      blocks.push({ type: 'raw', content: eol });
    }
  }

  blocks.push({ type: 'item', item });

  return {
    ...doc,
    items: [...doc.items, item],
    _blocks: blocks,
  };
}
