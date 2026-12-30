import { describe, expect, it } from 'vitest';
import {
  extractFrontmatter,
  serializeFrontmatter,
} from '../src/frontmatter.js';

describe('frontmatter', () => {
  it('parses valid YAML frontmatter and preserves body exactly', () => {
    const raw = `---
name: mission-control
tagline: "Track work cleanly" # inline comment
stack:
  - TypeScript
  - Node.js
updated: 2026-12-30
---

## Purpose

Hello world.
`;
    const result = extractFrontmatter(raw);
    expect(result.diagnostics).toEqual([]);
    expect(result.meta.hasFrontmatter).toBe(true);
    expect(result.meta.eol).toBe('\n');
    expect(result.data).toEqual({
      name: 'mission-control',
      tagline: 'Track work cleanly',
      stack: ['TypeScript', 'Node.js'],
      updated: '2026-12-30',
    });
    expect(result.body).toBe('\n## Purpose\n\nHello world.\n');

    const serialized = serializeFrontmatter(
      {
        name: result.data['name'],
        tagline: result.data['tagline'],
        stack: result.data['stack'],
        updated: result.data['updated'],
      },
      {},
      result.meta,
      ['name', 'tagline', 'stack', 'updated'],
    );
    expect(serialized + result.body).toBe(raw);
  });

  it('handles missing frontmatter cleanly', () => {
    const raw = '# No frontmatter here\n\nJust body text.\n';
    const result = extractFrontmatter(raw);
    expect(result.diagnostics).toEqual([]);
    expect(result.meta.hasFrontmatter).toBe(false);
    expect(result.data).toEqual({});
    expect(result.body).toBe(raw);
  });

  it('recovers from unclosed frontmatter and emits FRONTMATTER_UNCLOSED', () => {
    const raw = `---
name: broken-doc
tagline: Missing closing fence

## Purpose

Still readable body.
`;
    const result = extractFrontmatter(raw);
    expect(result.diagnostics.some((d) => d.code === 'FRONTMATTER_UNCLOSED')).toBe(
      true,
    );
    expect(result.diagnostics[0]?.line).toBe(1);
    expect(result.data['name']).toBe('broken-doc');
    expect(result.data['tagline']).toBe('Missing closing fence');
    expect(result.body).toBe('## Purpose\n\nStill readable body.\n');
  });

  it('recovers from malformed YAML with line diagnostics and sibling keys', () => {
    const raw = `---
name: resilient-app
bad_list: [unclosed
tagline: Still recovered
stack:
  - TypeScript
  - Vitest
updated: 2026-12-30
---

Body content.
`;
    const result = extractFrontmatter(raw);
    const parseErrors = result.diagnostics.filter(
      (d) => d.code === 'FRONTMATTER_PARSE_ERROR',
    );
    expect(parseErrors.length).toBeGreaterThan(0);
    expect(parseErrors.some((d) => typeof d.line === 'number')).toBe(true);
    expect(result.data['name']).toBe('resilient-app');
    expect(result.data['tagline']).toBe('Still recovered');
    expect(result.data['stack']).toEqual(['TypeScript', 'Vitest']);
    expect(result.data['updated']).toBe('2026-12-30');
    expect(result.body).toBe('\nBody content.\n');
  });

  it('emits FRONTMATTER_NOT_OBJECT for non-mapping YAML', () => {
    const raw = `---
- item-one
- item-two
---

Body.
`;
    const result = extractFrontmatter(raw);
    expect(result.diagnostics.some((d) => d.code === 'FRONTMATTER_NOT_OBJECT')).toBe(
      true,
    );
    expect(result.data).toEqual({});
    expect(result.body).toBe('\nBody.\n');
  });

  it('preserves comments, key order, and extra keys when updating a single field', () => {
    const raw = `---
# header comment
custom_key: keep-me
name: demo # name comment
tagline: "Original tagline"
stack:
  - TypeScript
updated: 2026-12-01
---
`;
    const result = extractFrontmatter(raw);
    const updated = serializeFrontmatter(
      {
        name: 'demo',
        tagline: 'Original tagline',
        stack: ['TypeScript'],
        updated: '2026-12-30',
      },
      { custom_key: 'keep-me' },
      result.meta,
      ['name', 'tagline', 'stack', 'updated'],
    );

    expect(updated).toContain('# header comment');
    expect(updated).toContain('# name comment');
    expect(updated).toContain('tagline: "Original tagline"');
    expect(updated).toContain('custom_key: keep-me');
    expect(updated).toContain('updated: 2026-12-30');
    expect(updated.indexOf('custom_key')).toBeLessThan(updated.indexOf('name:'));
  });

  it('preserves empty frontmatter round-trip', () => {
    const raw = '---\n---\nBody\n';
    const result = extractFrontmatter(raw);
    expect(result.diagnostics).toEqual([]);
    expect(result.meta.hasFrontmatter).toBe(true);
    const serialized = serializeFrontmatter({}, {}, result.meta, []);
    expect(serialized + result.body).toBe(raw);
  });

  it('preserves CRLF line endings', () => {
    const raw = '---\r\nname: crlf\r\n---\r\n\r\nBody\r\n';
    const result = extractFrontmatter(raw);
    expect(result.meta.eol).toBe('\r\n');
    const serialized = serializeFrontmatter(
      { name: 'crlf' },
      {},
      result.meta,
      ['name'],
    );
    expect(serialized + result.body).toBe(raw);
  });
});
