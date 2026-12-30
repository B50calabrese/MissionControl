# Mission Control Reflex (mission-control-reflex)

- **Session Start**: If `.mission-control/PULSE.md` exists, read it first. Skim `.mission-control/OVERVIEW.md` only when unfamiliar with the repository.
- **Capture Without Derailing**:
  - Unrelated bug discovered: append `- [ ] [tag] <summary>` (with brief repro/location notes) to `.mission-control/BUGS.md`.
  - Missing art, audio, or static asset noticed: append an entry to `.mission-control/ASSETS.md` following the `log-asset` format.
  - Log both and continue the active task.
- **Session End**: Before finishing a substantive session, update `.mission-control/PULSE.md` (`updated` date, `## Current Focus`, `## Blockers`, and append a dated one-line summary to `## Recent Runs`).
- **Formatting**: Preserve existing YAML frontmatter keys, enum values, and user formatting across `.mission-control/` files.
