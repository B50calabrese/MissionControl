# Improvements

Track concrete enhancements, refactors, and roadmap work items.

## Backlog

- [ ] [server] Implement local repo registry persistence and CRUD endpoints in `server/`
- [ ] [server] Expose REST endpoints for reading/updating `.mission-control/` documents via `@mission-control/shared`
- [ ] [server] Add filesystem watcher in `server/` to broadcast `.mission-control/` updates (SSE or WebSocket)
- [ ] [server] Expose `equipRepo`, `mc-validate`, and `mc-audit-assets` actions through the local API
- [ ] [web] Build multi-repo Pulse overview dashboard consuming the `server/` API
- [ ] [web] Add checklist management UI for `BUGS.md`, `IMPROVEMENTS.md`, and `EXPLORE.md`
- [ ] [web] Add Plan and Brief viewer/editor with `draft`/`ready`/`in-progress`/`done` transitions
- [ ] [web] Add Assets audit panel showing `target_path` disk status from `mc-audit-assets`

## Completed

- [x] [shared] Implement lossless Markdown/YAML parsers and serializers with Vitest suite
- [x] [plugin] Package Antigravity plugin manifest, `mission-control-reflex` rule, and 8 workflow skills
- [x] [cli] Implement `equipRepo`, `mc-validate`, and `mc-audit-assets` helpers and root npm scripts
