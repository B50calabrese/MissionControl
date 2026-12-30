import { describe, expect, it } from 'vitest';
import { parseBrief, serializeBrief } from '../src/parsers/brief.js';
import { parsePlan, serializePlan } from '../src/parsers/plan.js';

describe('plans/*.md parser & serializer', () => {
  it('parses valid plan and preserves free-form Markdown verbatim', () => {
    const raw = `---
id: 001-parser-design
title: Parser Design Spec
status: active
updated: 2026-12-30
author: neon
---

# Parser Design

Free-form body with tables, code, and arbitrary headings.

| Stage | Output |
| ----- | ------ |
| Lex   | Lines  |

### Deep Subsection

\`\`\`ts
export const x = 1;
\`\`\`
`;
    const result = parsePlan(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.frontmatter).toEqual({
      id: '001-parser-design',
      title: 'Parser Design Spec',
      status: 'active',
      updated: '2026-12-30',
    });
    expect(result.data.extraFrontmatter).toEqual({ author: 'neon' });
    expect(serializePlan(result.data)).toBe(raw);
  });

  it('reports invalid status and missing fields for malformed plans', () => {
    const raw = `---
id: 002-bad
status: pending
---

Body.
`;
    const result = parsePlan(raw);
    expect(result.valid).toBe(false);
    expect(result.data.frontmatter.status).toBe('draft');
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'title',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'updated',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'INVALID_ENUM_VALUE' && d.field === 'status',
      ),
    ).toBe(true);
  });
});

describe('briefs/*.md parser & serializer', () => {
  it('parses valid brief with canonical + extra sections and round-trips losslessly', () => {
    const raw = `---
id: 001-add-parser
title: Add Markdown Parser
status: in-progress
created: 2026-12-30
assignee: helium
---

# Brief

## Goal

Implement resilient Markdown parsing.

## Constraints

- Zero formatting destruction.

## Files/Context

- \`shared/src/frontmatter.ts\`

## Done Criteria

- [ ] All tests pass.

## Extra Notes

Keep notes intact.
`;
    const result = parseBrief(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.frontmatter).toEqual({
      id: '001-add-parser',
      title: 'Add Markdown Parser',
      status: 'in-progress',
      created: '2026-12-30',
    });
    expect(result.data.extraFrontmatter).toEqual({ assignee: 'helium' });
    expect(result.data.body).toEqual({
      goal: 'Implement resilient Markdown parsing.',
      constraints: '- Zero formatting destruction.',
      filesContext: '- `shared/src/frontmatter.ts`',
      doneCriteria: '- [ ] All tests pass.',
    });
    expect(serializeBrief(result.data)).toBe(raw);
  });

  it('warns on missing canonical brief sections and errors on invalid status', () => {
    const raw = `---
id: 002-brief
title: Partial Brief
status: blocked
created: 2026-12-30
---

## Goal

Only goal is filled in.
`;
    const result = parseBrief(raw);
    expect(result.valid).toBe(false);
    expect(result.data.frontmatter.status).toBe('draft');
    expect(
      result.diagnostics.some(
        (d) => d.code === 'INVALID_ENUM_VALUE' && d.field === 'status',
      ),
    ).toBe(true);
    for (const missing of ['Constraints', 'Files/Context', 'Done Criteria']) {
      expect(
        result.diagnostics.some(
          (d) => d.code === 'MISSING_SECTION' && d.field === missing,
        ),
      ).toBe(true);
    }
  });
});
