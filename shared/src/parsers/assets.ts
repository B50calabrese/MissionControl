import { extractFrontmatter, serializeFrontmatter } from '../frontmatter.js';
import { parseSections } from '../sections.js';
import {
  ASSET_STATUSES,
  type AssetEntry,
  type AssetStatus,
  type AssetsBlock,
  type AssetsDocument,
  type ParseResult,
} from '../types.js';
import { hasErrors } from './validation.js';

const CANONICAL_ASSET_FIELDS = new Set([
  'id',
  'title',
  'target_path',
  'dimensions',
  'style_notes',
  'placeholder_wired',
  'status',
]);

function stripBackticks(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('`') && trimmed.endsWith('`')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function splitAssetHeading(heading: string): { id: string; title: string } {
  const sepMatch = heading.match(/^(.+?)\s+(?:—|--|-|:)\s+(.+)$/);
  if (sepMatch && sepMatch[1] && sepMatch[2]) {
    return { id: sepMatch[1].trim(), title: sepMatch[2].trim() };
  }
  return { id: heading.trim(), title: '' };
}

function computeAssetSnapshot(entry: AssetEntry): string {
  return JSON.stringify({
    id: entry.id,
    title: entry.title,
    target_path: entry.target_path,
    dimensions: entry.dimensions,
    style_notes: entry.style_notes,
    placeholder_wired: entry.placeholder_wired,
    status: entry.status,
    notes: entry.notes,
  });
}

function formatAssetEntry(
  entry: AssetEntry,
  eol: '\n' | '\r\n',
  isLast: boolean,
): string {
  const heading = entry.title ? `## ${entry.id} — ${entry.title}` : `## ${entry.id}`;
  const lines = [
    heading,
    '',
    `- **id**: ${entry.id}`,
    `- **title**: ${entry.title}`,
    `- **target_path**: ${entry.target_path}`,
    `- **dimensions**: ${entry.dimensions}`,
    `- **style_notes**: ${entry.style_notes}`,
    `- **placeholder_wired**: ${entry.placeholder_wired}`,
    `- **status**: ${entry.status}`,
  ];

  const trimmedNotes = entry.notes.trim();
  if (trimmedNotes.length > 0) {
    lines.push('');
    lines.push(trimmedNotes.replace(/\r?\n/g, eol));
  }

  return lines.join(eol) + (isLast ? eol : `${eol}${eol}`);
}

export function parseAssets(content: string): ParseResult<AssetsDocument> {
  const { data, body, meta, diagnostics } = extractFrontmatter(content);
  const { preamble, sections } = parseSections(body);

  const entries: AssetEntry[] = [];
  const blocks: AssetsBlock[] = [];

  for (const section of sections) {
    const rawSection = section.rawHeading + section.content;
    const contentLines = section.content.split(/\r?\n/);

    const fields = new Map<string, string>();
    const noteLines: string[] = [];
    let matchedAnyField = false;

    for (const line of contentLines) {
      const fieldMatch = line.match(/^[-*+]\s+\*\*([A-Za-z0-9_]+)\*\*:\s*(.*)$/);
      if (fieldMatch && fieldMatch[1] && CANONICAL_ASSET_FIELDS.has(fieldMatch[1])) {
        matchedAnyField = true;
        fields.set(fieldMatch[1], stripBackticks(fieldMatch[2] ?? ''));
      } else {
        noteLines.push(line);
      }
    }

    if (!matchedAnyField) {
      blocks.push({ type: 'raw', content: rawSection });
      continue;
    }

    const headingParts = splitAssetHeading(section.heading);

    let id = fields.get('id');
    if (id === undefined) {
      id = headingParts.id;
    }
    if (!id.trim()) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'id',
        message: `Asset section "## ${section.heading}" is missing required field "id".`,
      });
      id = '';
    }

    let title = fields.get('title');
    if (title === undefined) {
      title = headingParts.title;
    }
    if (!title.trim()) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'title',
        message: `Asset "${id || section.heading}" is missing required field "title".`,
      });
      title = '';
    }

    const target_path = fields.get('target_path') ?? '';
    if (!fields.has('target_path') || !target_path.trim()) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'target_path',
        message: `Asset "${id || section.heading}" is missing required field "target_path".`,
      });
    }

    const dimensions = fields.get('dimensions') ?? '';
    if (!fields.has('dimensions') || !dimensions.trim()) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'dimensions',
        message: `Asset "${id || section.heading}" is missing required field "dimensions".`,
      });
    }

    const style_notes = fields.get('style_notes') ?? '';
    if (!fields.has('style_notes')) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'style_notes',
        message: `Asset "${id || section.heading}" is missing required field "style_notes".`,
      });
    }

    let placeholder_wired = false;
    if (!fields.has('placeholder_wired')) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'placeholder_wired',
        message: `Asset "${id || section.heading}" is missing required field "placeholder_wired".`,
      });
    } else {
      const rawBool = (fields.get('placeholder_wired') ?? '').trim().toLowerCase();
      if (rawBool === 'true') {
        placeholder_wired = true;
      } else if (rawBool === 'false') {
        placeholder_wired = false;
      } else {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_BOOLEAN_VALUE',
          field: 'placeholder_wired',
          message: `Asset "${id || section.heading}" field "placeholder_wired" must be true or false (got "${fields.get('placeholder_wired')}").`,
        });
      }
    }

    let status: AssetStatus = 'requested';
    if (!fields.has('status')) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_REQUIRED_FIELD',
        field: 'status',
        message: `Asset "${id || section.heading}" is missing required field "status".`,
      });
    } else {
      const rawStatus = (fields.get('status') ?? '').trim();
      if ((ASSET_STATUSES as readonly string[]).includes(rawStatus)) {
        status = rawStatus as AssetStatus;
      } else {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_ENUM_VALUE',
          field: 'status',
          message: `Asset "${id || section.heading}" field "status" must be one of: ${ASSET_STATUSES.join(', ')} (got "${rawStatus}").`,
        });
      }
    }

    const notes = noteLines.join(meta.eol).trim();

    const entry: AssetEntry = {
      id: id.trim(),
      title: title.trim(),
      target_path: target_path.trim(),
      dimensions: dimensions.trim(),
      style_notes: style_notes.trim(),
      placeholder_wired,
      status,
      notes,
    };
    entry._raw = {
      rawSection,
      headingLine: section.rawHeading,
      snapshot: computeAssetSnapshot(entry),
    };

    entries.push(entry);
    blocks.push({ type: 'asset', entry });
  }

  return {
    data: {
      kind: 'assets',
      ...(meta.hasFrontmatter ? { frontmatter: data } : {}),
      preamble,
      entries,
      _blocks: blocks,
      _meta: meta,
    },
    diagnostics,
    valid: !hasErrors(diagnostics),
  };
}

export function serializeAssets(doc: AssetsDocument): string {
  const eol = doc._meta.eol;
  let output = '';

  if (doc._meta.hasFrontmatter) {
    output += serializeFrontmatter(doc.frontmatter ?? {}, {}, doc._meta, []);
  }

  output += doc.preamble;

  for (let i = 0; i < doc._blocks.length; i++) {
    const block = doc._blocks[i];
    if (!block) continue;

    if (block.type === 'raw') {
      output += block.content;
      continue;
    }

    const { entry } = block;
    if (entry._raw && computeAssetSnapshot(entry) === entry._raw.snapshot) {
      output += entry._raw.rawSection;
    } else {
      const isLast = i === doc._blocks.length - 1;
      output += formatAssetEntry(entry, eol, isLast);
    }
  }

  return output;
}

export function appendAssetEntry(
  doc: AssetsDocument,
  newEntry: Omit<AssetEntry, '_raw'>,
): AssetsDocument {
  const eol = doc._meta.eol;
  const entry: AssetEntry = { ...newEntry };
  const blocks = [...doc._blocks];

  if (blocks.length > 0) {
    const lastIdx = blocks.length - 1;
    const lastBlock = blocks[lastIdx];
    const lastText =
      lastBlock?.type === 'raw'
        ? lastBlock.content
        : lastBlock?.entry._raw?.rawSection ?? '';

    if (lastText && !lastText.endsWith(`${eol}${eol}`)) {
      if (lastText.endsWith(eol)) {
        blocks.push({ type: 'raw', content: eol });
      } else {
        blocks.push({ type: 'raw', content: `${eol}${eol}` });
      }
    }
  } else if (doc.preamble.length > 0 && !doc.preamble.endsWith(`${eol}${eol}`)) {
    const sep = doc.preamble.endsWith(eol) ? eol : `${eol}${eol}`;
    blocks.push({ type: 'raw', content: sep });
  }

  blocks.push({ type: 'asset', entry });

  return {
    ...doc,
    entries: [...doc.entries, entry],
    _blocks: blocks,
  };
}
