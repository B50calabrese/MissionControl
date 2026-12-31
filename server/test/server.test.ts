import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { SseHub } from '../src/sse.js';
import type {
  EquipResponse,
  GlobalAssetsResponse,
  PortfolioResponse,
  RepoDetail,
} from '../src/types.js';
import { MissionControlWatcher } from '../src/watcher.js';

function createGitDir(parentDir: string, name: string): string {
  const repoDir = join(parentDir, name);
  mkdirSync(join(repoDir, '.git'), { recursive: true });
  return repoDir;
}

function seedOptedInRepo(repoDir: string): void {
  const mcDir = join(repoDir, '.mission-control');
  mkdirSync(join(mcDir, 'plans'), { recursive: true });
  mkdirSync(join(mcDir, 'briefs'), { recursive: true });
  mkdirSync(join(repoDir, 'public'), { recursive: true });

  writeFileSync(join(repoDir, 'public', 'existing.png'), 'png', 'utf8');

  writeFileSync(
    join(mcDir, 'OVERVIEW.md'),
    `---
name: alpha-app
tagline: Test opted-in repository
stack:
  - TypeScript
  - React
updated: 2026-12-30
---

# Overview

## Purpose

Used to verify server scanning.
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'PULSE.md'),
    `---
status: active
milestone: Milestone 1
updated: 2026-12-30
---

# Pulse

## Current Focus

- Build the local API

## Blockers

None.

## Recent Runs

- 2026-12-30: Initial run
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'BUGS.md'),
    `# Bugs

## Open

- [ ] [api] Fix timeout edge case

## Resolved

- [x] [init] Fixed typo
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'IMPROVEMENTS.md'),
    `# Improvements

## Backlog

- [ ] [ui] Add search filter
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'EXPLORE.md'),
    `# Explore

## Ideas

- [ ] [cache] Evaluate in-memory caching
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'ASSETS.md'),
    `# Assets

## missing-logo — Missing Logo

- **id**: missing-logo
- **title**: Missing Logo
- **target_path**: public/missing.svg
- **dimensions**: 64x64 SVG
- **style_notes**: Minimal monochrome
- **placeholder_wired**: false
- **status**: requested

Needed for header.

## existing-banner — Existing Banner

- **id**: existing-banner
- **title**: Existing Banner
- **target_path**: public/existing.png
- **dimensions**: 1200x400 PNG
- **style_notes**: Dark gradient
- **placeholder_wired**: true
- **status**: done

Already committed.
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'plans', '01-init.md'),
    `---
id: 01-init
title: Initial Architecture
status: active
updated: 2026-12-30
---

# Initial Architecture

Plan body content.
`,
    'utf8',
  );

  writeFileSync(
    join(mcDir, 'briefs', '01-ready.md'),
    `---
id: 01-ready
title: Wire API client
status: ready
created: 2026-12-30
---

# Wire API client

## Goal

Connect frontend to API.

## Constraints

Read-only view.

## Files & Context

- \`web/src/api/client.ts\`

## Done Criteria

- Client fetches portfolio.
`,
    'utf8',
  );
}

describe('Mission Control server', () => {
  let baseCodeDir: string;
  let alphaDir: string;
  let sseHub: SseHub;
  let watcher: MissionControlWatcher;
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    baseCodeDir = mkdtempSync(join(tmpdir(), 'mc-server-test-'));
    alphaDir = createGitDir(baseCodeDir, 'alpha');
    seedOptedInRepo(alphaDir);

    createGitDir(baseCodeDir, 'beta');
    mkdirSync(join(baseCodeDir, 'not-a-repo'), { recursive: true });

    sseHub = new SseHub(60_000);
    watcher = new MissionControlWatcher({
      baseCodeDir,
      debounceMs: 50,
      onRepoChanged: (repoId, changedPath, event) => {
        sseHub.broadcast('repo-updated', {
          repoId,
          changedPath,
          event,
          timestamp: new Date().toISOString(),
        });
      },
    });

    const app = createApp({ baseCodeDir, watcher, sseHub });
    server = createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    sseHub.close();
    await watcher.close();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    rmSync(baseCodeDir, { recursive: true, force: true });
  });

  it('classifies opted-in vs untracked Git repos and ignores non-Git dirs', async () => {
    const res = await fetch(`${baseUrl}/api/portfolio`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as PortfolioResponse;

    expect(body.optedIn).toHaveLength(1);
    expect(body.optedIn[0]?.id).toBe('alpha');
    expect(body.optedIn[0]?.name).toBe('alpha-app');
    expect(body.optedIn[0]?.counts).toMatchObject({
      openBugs: 1,
      totalBugs: 2,
      openImprovements: 1,
      exploreIdeas: 1,
      missingAssets: 1,
      unfulfilledAssets: 1,
      readyBriefs: 1,
      totalPlans: 1,
      totalBriefs: 1,
    });

    expect(body.untracked).toHaveLength(1);
    expect(body.untracked[0]?.id).toBe('beta');
  });

  it('returns parsed repo detail with asset existence checks and validation', async () => {
    const res = await fetch(`${baseUrl}/api/repos/alpha`);
    expect(res.status).toBe(200);
    const detail = (await res.json()) as RepoDetail;

    expect(detail.overview.tagline).toBe('Test opted-in repository');
    expect(detail.pulse.status).toBe('active');
    expect(detail.plans).toHaveLength(1);
    expect(detail.plans[0]?.title).toBe('Initial Architecture');
    expect(detail.briefs).toHaveLength(1);
    expect(detail.briefs[0]?.status).toBe('ready');

    const missing = detail.assets.entries.find((e) => e.id === 'missing-logo');
    const existing = detail.assets.entries.find((e) => e.id === 'existing-banner');
    expect(missing?.existsOnDisk).toBe(false);
    expect(existing?.existsOnDisk).toBe(true);
    expect(detail.validation.valid).toBe(true);
  });

  it('aggregates unfulfilled assets globally', async () => {
    const res = await fetch(`${baseUrl}/api/assets`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as GlobalAssetsResponse;

    expect(body.totalCount).toBe(1);
    expect(body.missingOnDiskCount).toBe(1);
    expect(body.items[0]?.id).toBe('missing-logo');
    expect(body.items[0]?.repoId).toBe('alpha');
    expect(body.items[0]?.existsOnDisk).toBe(false);
  });

  it('equips an untracked Git repo and rejects path traversal', async () => {
    const badRes = await fetch(`${baseUrl}/api/repos/..%2Falpha/equip`, {
      method: 'POST',
    });
    expect([400, 404]).toContain(badRes.status);

    const equipRes = await fetch(`${baseUrl}/api/repos/beta/equip`, {
      method: 'POST',
    });
    expect(equipRes.status).toBe(200);
    const equipped = (await equipRes.json()) as EquipResponse;

    expect(equipped.repoId).toBe('beta');
    expect(equipped.result.created.length).toBeGreaterThan(0);
    expect(equipped.hint).toContain('bootstrap-mission-control');

    const portfolioRes = await fetch(`${baseUrl}/api/portfolio`);
    const portfolio = (await portfolioRes.json()) as PortfolioResponse;
    expect(portfolio.optedIn.map((r) => r.id).sort()).toEqual(['alpha', 'beta']);
    expect(portfolio.untracked).toHaveLength(0);
  });

  it('emits connected and repo-updated SSE events when PULSE.md changes', async () => {
    const controller = new AbortController();
    const res = await fetch(`${baseUrl}/api/events`, { signal: controller.signal });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');

    const reader = res.body?.getReader();
    expect(reader).toBeDefined();

    const decoder = new TextDecoder();
    let buffer = '';

    const waitForEvent = async (eventName: string): Promise<string> => {
      const deadline = Date.now() + 5_000;
      while (Date.now() < deadline) {
        if (buffer.includes(`event: ${eventName}\n`)) {
          return buffer;
        }
        const chunk = await Promise.race([
          reader!.read(),
          new Promise<{ done: true; value: undefined }>((resolve) =>
            setTimeout(() => resolve({ done: true, value: undefined }), 500),
          ),
        ]);
        if (chunk.value) {
          buffer += decoder.decode(chunk.value, { stream: true });
        }
      }
      throw new Error(`Timed out waiting for SSE event "${eventName}". Buffer:\n${buffer}`);
    };

    try {
      await waitForEvent('connected');

      // Allow chokidar to settle its initial watch handle before mutating PULSE.md.
      await new Promise((resolve) => setTimeout(resolve, 200));

      const pulsePath = join(alphaDir, '.mission-control', 'PULSE.md');
      writeFileSync(
        pulsePath,
        `---
status: active
milestone: Milestone 2
updated: 2026-12-30
---

# Pulse

## Current Focus

- Verified SSE refresh

## Blockers

None.

## Recent Runs

- 2026-12-30: Updated
`,
        'utf8',
      );

      const received = await waitForEvent('repo-updated');
      expect(received).toContain('"repoId":"alpha"');
      expect(received).toContain('PULSE.md');
    } finally {
      controller.abort();
      await reader?.cancel().catch(() => undefined);
    }
  });
});
