---
name: sync-pulse
description: >-
  Use when syncing `.mission-control/PULSE.md`, `BUGS.md`, and
  `IMPROVEMENTS.md` with recent manual git commits and diffs.
---

# Sync Pulse

## Steps

1. Read `.mission-control/PULSE.md` and note its frontmatter `updated` date.
2. Inspect recent changes:
   - `git log --since=<updated> --oneline` (or `git log -n 10 --oneline` if none/stale).
   - `git diff --stat <base>..HEAD` or `git show --stat <commit>` for notable commits.
3. Update `.mission-control/PULSE.md`:
   - Set `updated` to today's `YYYY-MM-DD` date.
   - Update `milestone`, `## Current Focus`, and `## Blockers` if changed.
   - Append concise `- YYYY-MM-DD: <summary>` bullets to `## Recent Runs`.
4. Read `BUGS.md` and `IMPROVEMENTS.md`. Flip clearly resolved items from `- [ ]` to `- [x]`, preserving existing tags and indented notes.
5. Validate with `mc-validate` if available.
