---
name: pick-up-brief
description: >-
  Use when executing a specific brief or the next `ready` brief in
  `.mission-control/briefs/`, tracking status transitions and updating PULSE.md.
---

# Pick Up Brief

## Steps

1. Locate the target brief: use the specified file, or pick the lowest-numbered `.md` file in `.mission-control/briefs/` with frontmatter `status: ready`.
2. Flip its frontmatter `status` to `in-progress` and save before editing code.
3. Read only the files listed in `## Files/Context` (plus direct dependencies). Execute the work strictly within `## Goal` and `## Constraints`.
4. Verify every item in `## Done Criteria` (run listed builds/tests/checks).
5. On completion:
   - Check off verified items (`- [x]`) in `## Done Criteria`.
   - Set frontmatter `status: done`.
   - Update `.mission-control/PULSE.md` (`updated` date, append a one-line summary to `## Recent Runs`, update `## Current Focus`/`## Blockers` if needed).
6. If blocked, leave `status: in-progress`, record the blocker in `## Blockers` of `PULSE.md`, and report it clearly.
