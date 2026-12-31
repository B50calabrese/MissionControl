---
name: bootstrap-mission-control
description: >-
  Use when initializing or populating `.mission-control/` for an existing
  repository by inspecting its README, build files, docs, existing asset request
  markdowns, missing/placeholder assets, git history, and TODO/FIXME markers.
---

# Bootstrap Mission Control

## Steps

1. Inspect the repository:
   - `README.md` and `docs/` (if present).
   - Build/manifest files (`package.json`, `CMakeLists.txt`, `Makefile`, `Cargo.toml`, `pyproject.toml`).
   - Recent history: `git log -n 15 --oneline`.
   - Markers: search for `TODO` and `FIXME` comments in source files (skip vendor/build dirs).
   - Asset request docs: search for existing asset request markdown files (e.g., `*asset_request*.md`, `*asset-request*.md`, `*assets*.md` in `docs/` or repo root) and check asset folders/code references for missing, stub, or placeholder visual, audio, and static assets.
2. Populate `.mission-control/` files (preserve valid YAML frontmatter):
   - `OVERVIEW.md`: `name`, `tagline`, `stack` (YAML list), `updated` (`YYYY-MM-DD`); sections `## Purpose`, `## Core Pillars`, `## Key Entry Points`.
   - `PULSE.md`: `status` (`active|paused|maintenance|blocked`), `milestone`, `updated`; sections `## Current Focus`, `## Blockers`, `## Recent Runs`.
   - `BUGS.md`: add concrete `FIXME` defects as `- [ ] [tag] <summary>` with file/line notes.
   - `IMPROVEMENTS.md`: add actionable `TODO` items as `- [ ] [tag] <summary>`.
   - `EXPLORE.md`: add open-ended ideas or architectural spikes as `- [ ] [tag] <summary>`.
   - `ASSETS.md`: migrate every unfulfilled item from existing `asset_request` markdowns and log discovered missing/placeholder assets using the exact parser-compatible `log-asset` format (`## <id> — <Title>` with `id`, `title`, repo-relative `target_path`, `dimensions`, `style_notes`, boolean `placeholder_wired`, and `status`: `requested|in-progress|done`). Note the source doc path in the entry notes when migrating.
   - `plans/` (when applicable): reference or import active roadmap/design docs with valid plan frontmatter (`id`, `title`, `status`, `updated`).
3. Remove starter placeholder entries once replaced with real findings.
4. Validate: run `mc-validate` and `mc-audit-assets` (e.g., `npm run mc-validate -- <repo> && npm run mc-audit-assets -- <repo>`) and fix any reported errors.
