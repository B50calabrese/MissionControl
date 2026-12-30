---
name: draft-plan
description: >-
  Use when turning a feature idea or `.mission-control/EXPLORE.md` bullet into
  a structured planning document in `.mission-control/plans/`.
---

# Draft Plan

## Steps

1. Identify the source idea (user prompt or a bullet in `.mission-control/EXPLORE.md`).
2. Inspect only the relevant source files, interfaces, and existing plans to ground the design in actual code.
3. Determine the next plan number in `.mission-control/plans/` (`<NN>-<slug>.md`, e.g., `02-file-watcher.md`).
4. Write the plan with valid frontmatter and sections:
   - Frontmatter: `id` (matching filename stem), `title`, `status: draft`, `updated` (`YYYY-MM-DD`).
   - Sections: `## Context`, `## Proposed Approach`, `## Risks & Trade-offs`.
5. Keep steps concrete and reference real file paths. Leave `EXPLORE.md` checked or cross-linked if sourced from there.
6. Validate with `mc-validate` if available.
