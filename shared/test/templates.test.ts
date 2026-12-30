import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  parseAssets,
  parseBrief,
  parseChecklist,
  parseOverview,
  parsePlan,
  parsePulse,
  serializeAssets,
  serializeBrief,
  serializeChecklist,
  serializeOverview,
  serializePlan,
  serializePulse,
} from '../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatesDir = resolve(__dirname, '../../plugin/templates');

function readTemplate(relPath: string): string {
  return readFileSync(resolve(templatesDir, relPath), 'utf8');
}

describe('plugin/templates starter files', () => {
  it('OVERVIEW.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('OVERVIEW.md');
    const result = parseOverview(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializeOverview(result.data)).toBe(raw);
  });

  it('PULSE.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('PULSE.md');
    const result = parsePulse(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializePulse(result.data)).toBe(raw);
  });

  it('BUGS.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('BUGS.md');
    const result = parseChecklist(raw, 'bugs');
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializeChecklist(result.data)).toBe(raw);
  });

  it('IMPROVEMENTS.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('IMPROVEMENTS.md');
    const result = parseChecklist(raw, 'improvements');
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializeChecklist(result.data)).toBe(raw);
  });

  it('EXPLORE.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('EXPLORE.md');
    const result = parseChecklist(raw, 'explore');
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializeChecklist(result.data)).toBe(raw);
  });

  it('ASSETS.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('ASSETS.md');
    const result = parseAssets(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializeAssets(result.data)).toBe(raw);
  });

  it('plans/001-sample-plan.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('plans/001-sample-plan.md');
    const result = parsePlan(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializePlan(result.data)).toBe(raw);
  });

  it('briefs/001-sample-brief.md is valid with zero diagnostics and lossless round-trip', () => {
    const raw = readTemplate('briefs/001-sample-brief.md');
    const result = parseBrief(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(serializeBrief(result.data)).toBe(raw);
  });
});
