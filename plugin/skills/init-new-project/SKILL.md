---
name: init-new-project
description: >-
  Use when kicking off a brand-new or empty repository with Mission Control via
  a short 3-4 question interview to generate OVERVIEW.md, PULSE.md, and an
  initial architecture plan.
---

# Init New Project

## Steps

1. Ask 3-4 concise kickoff questions in one turn (skip any already answered):
   - Purpose, target user, and core problem solved.
   - Primary tech stack and runtime/build tooling.
   - Key architectural pillars or hard constraints.
   - Initial milestone (first shippable slice).
2. Generate `.mission-control/` files (use today's `YYYY-MM-DD` date):
   - `OVERVIEW.md`: frontmatter (`name`, `tagline`, `stack`, `updated`) and `## Purpose`, `## Core Pillars`, `## Key Entry Points`.
   - `PULSE.md`: frontmatter (`status: active`, `milestone`, `updated`) and `## Current Focus`, `## Blockers`, `## Recent Runs`.
   - `plans/01-initial-architecture.md`: frontmatter (`id: 01-initial-architecture`, `title`, `status: draft`, `updated`) and `## Context`, `## Proposed Approach`, `## Risks & Trade-offs`.
3. Validate with `mc-validate` if available and confirm zero errors.
