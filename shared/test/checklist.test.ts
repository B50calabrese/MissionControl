import { describe, expect, it } from 'vitest';
import {
  appendChecklistItem,
  parseChecklist,
  serializeChecklist,
} from '../src/parsers/checklist.js';

describe('Checklist parser & serializer (BUGS, IMPROVEMENTS, EXPLORE)', () => {
  it('parses tags, checked states, nested notes, sub-bullets, and sections', () => {
    const raw = `---
custom: keep
---

# Bugs

Intro note that must stay untouched.

## Open

- [ ] [ui] [p1] Overflow on mobile nav
  - Repro at 320px width
  - Expected: wrap gracefully

  Additional paragraph note.
* [X] [parser] Handle CRLF input
  - Confirmed on fixture

\`\`\`markdown
- [ ] [ignored] Inside a fenced code block
## Fake Section
\`\`\`

## Resolved

+ [x] Fixed startup race
`;
    const result = parseChecklist(raw, 'bugs');
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.frontmatter).toEqual({ custom: 'keep' });
    expect(result.data.items).toHaveLength(3);

    expect(result.data.items[0]).toMatchObject({
      checked: false,
      tags: ['ui', 'p1'],
      text: 'Overflow on mobile nav',
      section: 'Open',
      notes: [
        '- Repro at 320px width',
        '- Expected: wrap gracefully',
        '',
        'Additional paragraph note.',
      ],
    });

    expect(result.data.items[1]).toMatchObject({
      checked: true,
      tags: ['parser'],
      text: 'Handle CRLF input',
      section: 'Open',
      notes: ['- Confirmed on fixture'],
    });

    expect(result.data.items[2]).toMatchObject({
      checked: true,
      tags: [],
      text: 'Fixed startup race',
      section: 'Resolved',
      notes: [],
    });

    expect(serializeChecklist(result.data)).toBe(raw);
  });

  it('keeps nested checkboxes as notes under their parent item', () => {
    const raw = `## Backlog

- [ ] [dx] Improve CLI output
  - [ ] Add colored errors
  - [x] Support --json flag
`;
    const result = parseChecklist(raw, 'improvements');
    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0]?.notes).toEqual([
      '- [ ] Add colored errors',
      '- [x] Support --json flag',
    ]);
    expect(serializeChecklist(result.data)).toBe(raw);
  });

  it('emits warning for empty checklist items', () => {
    const raw = `- [ ] [tag] \n- [ ] Real item\n`;
    const result = parseChecklist(raw, 'explore');
    expect(result.valid).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'EMPTY_CHECKLIST_ITEM' && d.severity === 'warning',
      ),
    ).toBe(true);
  });

  it('formats only modified items and preserves untouched raw blocks verbatim', () => {
    const raw = `* [X] [legacy] Keep exact marker and uppercase X
- [ ] [target] Toggle me
  - Original note
`;
    const result = parseChecklist(raw, 'bugs');
    const second = result.data.items[1];
    if (!second) throw new Error('Expected second item');
    second.checked = true;

    const out = serializeChecklist(result.data);
    expect(out).toBe(
      `* [X] [legacy] Keep exact marker and uppercase X\n- [x] [target] Toggle me\n  - Original note\n`,
    );
  });

  it('appends new items at end without mutating existing formatting', () => {
    const raw = `# Explore

* [ ] [idea] Original idea
  - Some note
`;
    const parsed = parseChecklist(raw, 'explore');
    const updated = appendChecklistItem(parsed.data, {
      tags: ['perf'],
      text: 'Benchmark large markdown files',
      notes: ['- Target 10MB file under 50ms'],
    });

    expect(updated.items).toHaveLength(2);
    expect(parsed.data.items).toHaveLength(1);
    expect(serializeChecklist(updated)).toBe(
      `# Explore\n\n* [ ] [idea] Original idea\n  - Some note\n- [ ] [perf] Benchmark large markdown files\n  - Target 10MB file under 50ms\n`,
    );
  });

  it('appends new items under a matching ## section', () => {
    const raw = `# Bugs

## Open

- [ ] [ui] Existing open bug

## Resolved

- [x] [api] Existing resolved bug
`;
    const parsed = parseChecklist(raw, 'bugs');
    const updated = appendChecklistItem(
      parsed.data,
      {
        tags: ['crash'],
        text: 'New open bug',
        notes: ['- Stack trace attached'],
      },
      { section: 'Open' },
    );

    const out = serializeChecklist(updated);
    expect(out).toBe(`# Bugs

## Open

- [ ] [ui] Existing open bug
- [ ] [crash] New open bug
  - Stack trace attached

## Resolved

- [x] [api] Existing resolved bug
`);
  });

  it('appends to a matching empty section before the next section', () => {
    const raw = `## Open

## Resolved

- [x] Done item
`;
    const parsed = parseChecklist(raw, 'bugs');
    const updated = appendChecklistItem(
      parsed.data,
      { text: 'First open item' },
      { section: 'Open' },
    );

    expect(serializeChecklist(updated)).toBe(`## Open

- [ ] First open item

## Resolved

- [x] Done item
`);
  });
});
