import { describe, expect, it } from 'vitest';
import { parseOverview, serializeOverview } from '../src/parsers/overview.js';
import { parsePulse, serializePulse } from '../src/parsers/pulse.js';

describe('OVERVIEW.md parser & serializer', () => {
  it('parses valid OVERVIEW.md and round-trips losslessly', () => {
    const raw = `---
name: MissionControl
tagline: Markdown-first project cockpit # keep comment
stack:
  - TypeScript
  - Node.js
updated: 2026-12-30
owner: platform-team
---

# Overview

Custom intro paragraph.

## Purpose

Centralize plans, status, and briefs.

## Core Pillars

- Local-first
- Transparent

## Key Entry Points

- \`shared/src/index.ts\`

## Custom User Notes

\`\`\`markdown
## Not a Real Section
\`\`\`

Extra trailing note.
`;
    const result = parseOverview(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.frontmatter).toEqual({
      name: 'MissionControl',
      tagline: 'Markdown-first project cockpit',
      stack: ['TypeScript', 'Node.js'],
      updated: '2026-12-30',
    });
    expect(result.data.extraFrontmatter).toEqual({ owner: 'platform-team' });
    expect(result.data.body.purpose).toBe('Centralize plans, status, and briefs.');
    expect(result.data.body.corePillars).toBe('- Local-first\n- Transparent');
    expect(result.data.body.keyEntryPoints).toBe('- `shared/src/index.ts`');
    expect(result.data.sections.map((s) => s.heading)).toEqual([
      'Purpose',
      'Core Pillars',
      'Key Entry Points',
      'Custom User Notes',
    ]);

    expect(serializeOverview(result.data)).toBe(raw);
  });

  it('updates modified fields while preserving extra sections and frontmatter', () => {
    const raw = `---
name: App
tagline: Original
stack:
  - TypeScript
updated: 2026-12-01
custom: value
---

## Purpose

Old purpose.

## Core Pillars

- Fast

## Key Entry Points

- \`src/main.ts\`

## Architecture Notes

Keep this exact text.
`;
    const result = parseOverview(raw);
    result.data.frontmatter.updated = '2026-12-30';
    result.data.body.purpose = 'New purpose.';

    const out = serializeOverview(result.data);
    expect(out).toContain('updated: 2026-12-30');
    expect(out).toContain('custom: value');
    expect(out).toContain('New purpose.');
    expect(out).toContain('## Architecture Notes\n\nKeep this exact text.\n');
    expect(out).not.toContain('Old purpose.');
  });

  it('reports errors for missing required fields and warns for coerced stack', () => {
    const raw = `---
name: App
stack: TypeScript, Node.js
---

## Purpose

Only purpose present.
`;
    const result = parseOverview(raw);
    expect(result.valid).toBe(false);
    expect(result.data.frontmatter.stack).toEqual(['TypeScript', 'Node.js']);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'FIELD_COERCED' && d.severity === 'warning' && d.field === 'stack',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'tagline',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_REQUIRED_FIELD' && d.field === 'updated',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_SECTION' && d.field === 'Core Pillars',
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(
        (d) => d.code === 'MISSING_SECTION' && d.field === 'Key Entry Points',
      ),
    ).toBe(true);
  });

  it('appends a newly populated missing canonical section on serialize', () => {
    const raw = `---
name: App
tagline: Demo
stack:
  - TS
updated: 2026-12-30
---

## Purpose

Initial.
`;
    const result = parseOverview(raw);
    result.data.body.corePillars = '- Simplicity';
    const out = serializeOverview(result.data);
    expect(out).toContain('## Core Pillars\n\n- Simplicity\n');
  });
});

describe('PULSE.md parser & serializer', () => {
  it('parses valid PULSE.md and round-trips losslessly', () => {
    const raw = `---
status: active
milestone: Phase 1 — Shared parser
updated: 2026-12-30
---

## Current Focus

Implementing parser tests.

## Blockers

None.

## Recent Runs

- 2026-12-30: Created workspace scaffold.
`;
    const result = parsePulse(raw);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.data.frontmatter).toEqual({
      status: 'active',
      milestone: 'Phase 1 — Shared parser',
      updated: '2026-12-30',
    });
    expect(serializePulse(result.data)).toBe(raw);
  });

  it('rejects invalid status with error diagnostic and falls back to active', () => {
    const raw = `---
status: unknown-state
milestone: M1
updated: 2026-12-30
---

## Current Focus

Testing.

## Blockers

None.

## Recent Runs

None.
`;
    const result = parsePulse(raw);
    expect(result.valid).toBe(false);
    expect(result.data.frontmatter.status).toBe('active');
    expect(
      result.diagnostics.some(
        (d) => d.code === 'INVALID_ENUM_VALUE' && d.field === 'status',
      ),
    ).toBe(true);
  });

  it('supports all valid pulse statuses', () => {
    for (const status of ['active', 'paused', 'maintenance', 'blocked'] as const) {
      const raw = `---
status: ${status}
milestone: M1
updated: 2026-12-30
---

## Current Focus

Focus.

## Blockers

None.

## Recent Runs

None.
`;
      const result = parsePulse(raw);
      expect(result.valid).toBe(true);
      expect(result.data.frontmatter.status).toBe(status);
    }
  });
});
