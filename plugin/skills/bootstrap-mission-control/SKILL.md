---
name: bootstrap-mission-control
description: >-
  Use when initializing or populating `.mission-control/` for an existing
  repository by inspecting its README, build files, docs, git history, and
  TODO/FIXME markers.
---

# Bootstrap Mission Control

## Steps

1. Inspect the repository:
   - `README.md` and `docs/` (if present).
   - Build/manifest files (`package.json`, `CMakeLists.txt`, `Makefile`, `Cargo.toml`, `pyproject.toml`).
   - Recent history: `git log -n 15 --oneline`.
   - Markers: search for `TODO` and `FIXME` comments in source files (skip vendor/build dirs).
2. Populate `.mission-control/` files (preserve valid YAML frontmatter):
   - `OVERVIEW.md`: `name`, `tagline`, `stack` (YAML list), `updated` (`YYYY-MM-DD`); sections `## Purpose`, `## Core Pillars`, `## Key Entry Points`.
   - `PULSE.md`: `status` (`active|paused|maintenance|blocked`), `milestone`, `updated`; sections `## Current Focus`, `## Blockers`, `## Recent Runs`.
   - `BUGS.md`: add concrete `FIXME` defects as `- [ ] [tag] <summary>` with file/line notes.
   - `IMPROVEMENTS.md`: add actionable `TODO` items as `- [ ] [tag] <summary>`.
3. Remove starter placeholder entries once replaced with real findings.
4. Validate: run `mc-validate` (e.g., `npm run mc-validate -- <repo>`) and fix any reported errors.
