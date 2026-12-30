---
name: archive-completed
description: >-
  Use when archiving checked items from `BUGS.md` and `IMPROVEMENTS.md`, and
  `status: done` entries from `ASSETS.md`, into `.mission-control/ARCHIVE.md`.
---

# Archive Completed

## Steps

1. Read `.mission-control/BUGS.md`, `IMPROVEMENTS.md`, and `ASSETS.md`.
2. Collect completed entries:
   - `BUGS.md` / `IMPROVEMENTS.md`: `- [x]` items together with their indented child notes.
   - `ASSETS.md`: asset sections where `**status**: done`.
3. If nothing is completed, stop and report no changes.
4. Append the collected entries to `.mission-control/ARCHIVE.md` (creating it if missing with `# Archive`) under today's `## YYYY-MM-DD` heading and source subheadings (`### Bugs`, `### Improvements`, `### Assets`), omitting empty subheadings.
5. Remove only the moved entries from the source files, preserving headings, open items, frontmatter, and formatting.
6. Validate with `mc-validate` if available.
