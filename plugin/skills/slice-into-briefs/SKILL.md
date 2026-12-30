---
name: slice-into-briefs
description: >-
  Use when breaking a planning document in `.mission-control/plans/` into 2-5
  small, self-contained, agent-ready work orders in `.mission-control/briefs/`.
---

# Slice Into Briefs

## Steps

1. Read the target plan in `.mission-control/plans/` and inspect referenced files.
2. Split the work into 2-5 cohesive, independently verifiable slices. Determine the next sequence numbers in `.mission-control/briefs/` (`<NNN>-<slug>.md`).
3. Write each brief with valid frontmatter and sections:
   - Frontmatter: `id` (filename stem), `title`, `status: ready`, `created` (`YYYY-MM-DD`).
   - `## Goal`: one concise outcome statement.
   - `## Constraints`: hard rules, scope boundaries, and conventions to preserve.
   - `## Files/Context`: exact repo-relative file paths to read or modify.
   - `## Done Criteria`: verifiable `- [ ]` checkboxes (build, test, behavior).
4. Order slices so dependencies flow forward; avoid overlapping edits between sibling briefs.
5. Validate with `mc-validate` if available.
