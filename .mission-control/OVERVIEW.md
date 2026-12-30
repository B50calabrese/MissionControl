---
name: mission-control
tagline: Local-first project memory, Antigravity plugin workflows, and dashboard for multi-repo engineering
stack:
  - TypeScript
  - Node.js
  - Vitest
  - Express (planned)
  - React / Vite (planned)
updated: 2026-12-30
---

# Overview

## Purpose

Mission Control provides structured, Git-friendly project memory (`.mission-control/`), a reusable Antigravity plugin with low-overhead reflexes and workflow skills, deterministic CLI helpers, and a planned local web dashboard for tracking bugs, improvements, plans, briefs, and assets across repositories.

## Core Pillars

- **Local-First & Lossless**: Canonical state lives in plain Markdown/YAML files inside `.mission-control/` with lossless parser round-tripping.
- **Token-Efficient Agent Workflows**: Concise always-on reflex rules paired with progressive-disclosure skills keep session overhead minimal.
- **Deterministic Tooling**: Repo equipping, schema validation, and asset auditing run via repeatable Node/TypeScript CLI tools without implicit Git commits.

## Key Entry Points

- `shared/src/index.ts` — Shared Markdown/YAML parsers, serializers, types, and deterministic tool APIs.
- `shared/src/tools/` — `equipRepo`, `validateMissionControlRepo`, and `auditRepoAssets` implementations.
- `shared/src/cli/` — CLI wrappers exposed via root `package.json` (`equip`, `mc-validate`, `mc-audit-assets`).
- `plugin/plugin.json` — Local Antigravity plugin manifest, `rules/AGENTS.md` reflex rule, `skills/`, and `templates/`.
- `server/src/index.ts` — Placeholder for Phase 3 local REST API and file-watcher service.
- `web/src/index.ts` — Placeholder for Phase 4 local dashboard UI.
