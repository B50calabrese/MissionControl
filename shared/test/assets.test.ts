import { describe, expect, it } from 'vitest';
import {
  appendAssetEntry,
  parseAssets,
  serializeAssets,
} from '../src/parsers/assets.js';

describe('ASSETS.md parser & serializer', () => {
  it('parses structured asset entries, preserves extra notes and non-asset sections, and round-trips losslessly', () => {
    const raw = `# Assets

Track project media here.

## logo-mark — Logo Mark

- **id**: logo-mark
- **title**: Logo Mark
- **target_path**: \`web/public/logo.svg\`
- **dimensions**: 256x256
- **style_notes**: Crisp monochrome vector mark.
- **placeholder_wired**: true
- **status**: in-progress

Reference: see Figma frame #12.

## Reference Links

- Brand palette doc: https://example.com/palette
`;
    const result = parseAssets(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.entries).toHaveLength(1);
    expect(result.data.entries[0]).toMatchObject({
      id: 'logo-mark',
      title: 'Logo Mark',
      target_path: 'web/public/logo.svg',
      dimensions: '256x256',
      style_notes: 'Crisp monochrome vector mark.',
      placeholder_wired: true,
      status: 'in-progress',
      notes: 'Reference: see Figma frame #12.',
    });

    expect(serializeAssets(result.data)).toBe(raw);
  });

  it('validates missing fields, invalid status, and invalid placeholder_wired', () => {
    const raw = `## broken-asset — Broken Asset

- **target_path**:
- **placeholder_wired**: maybe
- **status**: shipped
`;
    const result = parseAssets(raw);
    expect(result.valid).toBe(false);
    expect(result.data.entries[0]?.id).toBe('broken-asset');
    expect(result.data.entries[0]?.title).toBe('Broken Asset');
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'target_path',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'dimensions',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'style_notes',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'INVALID_BOOLEAN_VALUE' && d.field === 'placeholder_wired',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'INVALID_ENUM_VALUE' && d.field === 'status',
      ),
    ).toBe(true);
  });

  it('allows empty style_notes when the key is explicitly present', () => {
    const raw = `## icon — App Icon

- **id**: icon
- **title**: App Icon
- **target_path**: web/public/icon.png
- **dimensions**: 64x64
- **style_notes**:
- **placeholder_wired**: false
- **status**: requested
`;
    const result = parseAssets(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.entries[0]?.style_notes).toBe('');
  });

  it('re-formats only modified entries and appends new entries cleanly', () => {
    const raw = `# Assets

## hero — Hero Image

- **id**: hero
- **title**: Hero Image
- **target_path**: \`web/public/hero.png\`
- **dimensions**: 1920x1080
- **style_notes**: Dark theme
- **placeholder_wired**: true
- **status**: requested
`;
    const parsed = parseAssets(raw);
    const updated = appendAssetEntry(parsed.data, {
      id: 'empty-state',
      title: 'Empty State Illustration',
      target_path: 'web/public/empty.svg',
      dimensions: '480x320',
      style_notes: 'Minimal line art',
      placeholder_wired: false,
      status: 'requested',
      notes: 'Use CSS theme variables.',
    });

    const out = serializeAssets(updated);
    // Original entry stays verbatim (including backticks).
    expect(out).toContain('- **target_path**: `web/public/hero.png`');
    expect(out).toContain('## empty-state — Empty State Illustration');
    expect(out).toContain('Use CSS theme variables.');

    // Re-parse the serialized result to ensure schema validity.
    const reparsed = parseAssets(out);
    expect(reparsed.valid).toBe(true);
    expect(reparsed.diagnostics).toEqual([]);
    expect(reparsed.data.entries).toHaveLength(2);
  });

  it('re-serializes a modified entry with updated status', () => {
    const raw = `## hero — Hero Image

- **id**: hero
- **title**: Hero Image
- **target_path**: web/public/hero.png
- **dimensions**: 1920x1080
- **style_notes**: Dark theme
- **placeholder_wired**: true
- **status**: requested
`;
    const parsed = parseAssets(raw);
    const entry = parsed.data.entries[0];
    if (!entry) throw new Error('Expected entry');
    entry.status = 'done';

    const out = serializeAssets(parsed.data);
    expect(out).toContain('- **status**: done');
    expect(parseAssets(out).valid).toBe(true);
  });
});
