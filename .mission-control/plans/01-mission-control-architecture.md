---
id: 01-mission-control-architecture
title: Mission Control Architecture & Roadmap
status: active
updated: 2026-12-30
---

# Mission Control Architecture & Roadmap

## Context

Agents working across multiple local repositories need lightweight, persistent project context without cloud dependencies or bloated system prompts. Mission Control stores canonical state in `.mission-control/` Markdown/YAML files inside each repo and layers reusable tooling on top.

## Proposed Approach

1. **Phase 1 — Shared Schema & Parsers (`shared/`)** *(Done)*:
   - Lossless frontmatter, section, checklist, asset, plan, and brief parsers/serializers with validation diagnostics and template round-trip tests.
2. **Phase 2 — Antigravity Plugin, CLI Helpers & Dogfooding (`plugin/`, `shared/src/tools/`, `shared/src/cli/`)** *(Active)*:
   - Package `plugin/` with `plugin.json`, concise always-on `rules/AGENTS.md`, and 8 focused workflow skills (`bootstrap-mission-control`, `init-new-project`, `sync-pulse`, `draft-plan`, `slice-into-briefs`, `pick-up-brief`, `log-asset`, `archive-completed`).
   - Provide `equipRepo`, `validateMissionControlRepo`, and `auditRepoAssets` libraries and root npm CLI wrappers (`equip`, `mc-validate`, `mc-audit-assets`).
   - Equip `mission-control` itself as the live fixture for Phase 3.
3. **Phase 3 — Local Server & API (`server/`)** *(Planned)*:
   - Repo registry (persisted locally), REST endpoints backed by `@mission-control/shared` parsers/tools, and filesystem watcher emitting live change notifications (SSE/WebSocket).
   - Strict path confinement and non-destructive writes preserving user formatting.
4. **Phase 4 — Web Dashboard (`web/`)** *(Planned)*:
   - Multi-repo Pulse overview, Bug/Improvement/Explore checklist views, Plan/Brief editor and status transitions, and Asset audit panel highlighting missing vs. existing target paths.

## Risks & Trade-offs

- **Monorepo plugin layout**: `plugin/` doubles as an npm workspace package (`src/`, `dist/`, `package.json`) and an Antigravity plugin directory. Keep `plugin.json` clean and verify with `agy plugin validate plugin/`.
- **Concurrent edits**: Agents and users may edit `.mission-control/` files directly while Phase 3 watches disk; preserve lossless round-tripping and reload before writing.
- **Token overhead**: Keep `plugin/rules/AGENTS.md` minimal and rely on progressive disclosure for skills so always-on context cost stays low.
