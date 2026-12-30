import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  auditRepoAssets,
  equipRepo,
  validateMissionControlRepo,
} from '../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../..');
const pluginRoot = resolve(repoRoot, 'plugin');

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'mc-tools-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('equipRepo', () => {
  it('scaffolds .mission-control/ and wires .agents/ configs idempotently', () => {
    const target = makeTempDir();

    const first = equipRepo(target);
    expect(first.created).toContain('.mission-control/OVERVIEW.md');
    expect(first.created).toContain('.mission-control/PULSE.md');
    expect(first.created).toContain('.mission-control/BUGS.md');
    expect(first.created).toContain('.mission-control/IMPROVEMENTS.md');
    expect(first.created).toContain('.mission-control/EXPLORE.md');
    expect(first.created).toContain('.mission-control/ASSETS.md');
    expect(first.created).toContain('.mission-control/plans/001-sample-plan.md');
    expect(first.created).toContain('.mission-control/briefs/001-sample-brief.md');
    expect(first.created).toContain('.agents/plugins.json');
    expect(first.created).toContain('.agents/rules.json');
    expect(first.updated).toEqual([]);
    expect(first.skipped).toEqual([]);

    const pluginsJson = JSON.parse(
      readFileSync(join(target, '.agents/plugins.json'), 'utf8'),
    ) as { entries: Array<{ path: string; include_only?: string[] }> };
    expect(pluginsJson.entries).toEqual([
      { path: repoRoot, include_only: ['plugin'] },
    ]);

    const rulesJson = JSON.parse(
      readFileSync(join(target, '.agents/rules.json'), 'utf8'),
    ) as { entries: Array<{ path: string }> };
    expect(rulesJson.entries).toEqual([{ path: join(pluginRoot, 'rules') }]);

    const second = equipRepo(target);
    expect(second.created).toEqual([]);
    expect(second.updated).toEqual([]);
    expect(second.skipped.length).toBe(first.created.length);
  });

  it('preserves existing customized OVERVIEW.md, .agents entries, and real plans/briefs', () => {
    const target = makeTempDir();
    mkdirSync(join(target, '.mission-control/plans'), { recursive: true });
    mkdirSync(join(target, '.mission-control/briefs'), { recursive: true });
    mkdirSync(join(target, '.agents'), { recursive: true });

    const customOverview = '---\nname: custom\ntagline: Custom\nstack:\n  - Go\nupdated: 2026-12-30\n---\n';
    writeFileSync(join(target, '.mission-control/OVERVIEW.md'), customOverview, 'utf8');
    writeFileSync(
      join(target, '.mission-control/plans/01-real-plan.md'),
      '---\nid: 01-real-plan\ntitle: Real Plan\nstatus: active\nupdated: 2026-12-30\n---\n',
      'utf8',
    );
    writeFileSync(
      join(target, '.mission-control/briefs/001-real-brief.md'),
      '---\nid: 001-real-brief\ntitle: Real Brief\nstatus: ready\ncreated: 2026-12-30\n---\n',
      'utf8',
    );
    writeFileSync(
      join(target, '.agents/plugins.json'),
      JSON.stringify({ entries: [{ path: '/other/plugins' }] }, null, 2),
      'utf8',
    );

    const res = equipRepo(target);
    expect(res.skipped).toContain('.mission-control/OVERVIEW.md');
    expect(res.skipped).toContain('.mission-control/plans/001-sample-plan.md');
    expect(res.skipped).toContain('.mission-control/briefs/001-sample-brief.md');
    expect(res.updated).toContain('.agents/plugins.json');

    expect(readFileSync(join(target, '.mission-control/OVERVIEW.md'), 'utf8')).toBe(
      customOverview,
    );
    expect(existsSync(join(target, '.mission-control/plans/001-sample-plan.md'))).toBe(false);
    expect(existsSync(join(target, '.mission-control/briefs/001-sample-brief.md'))).toBe(false);

    const pluginsJson = JSON.parse(
      readFileSync(join(target, '.agents/plugins.json'), 'utf8'),
    ) as { entries: Array<{ path: string; include_only?: string[] }> };
    expect(pluginsJson.entries).toHaveLength(2);
    expect(pluginsJson.entries[0]).toEqual({ path: '/other/plugins' });
    expect(pluginsJson.entries[1]).toEqual({ path: repoRoot, include_only: ['plugin'] });
  });
});

describe('validateMissionControlRepo', () => {
  it('passes on a freshly equipped repo', () => {
    const target = makeTempDir();
    equipRepo(target);

    const result = validateMissionControlRepo(target);
    expect(result.valid).toBe(true);
    expect(result.errorCount).toBe(0);
    expect(result.files.length).toBeGreaterThanOrEqual(8);
  });

  it('fails on malformed YAML, invalid enum, and missing required fields', () => {
    const target = makeTempDir();
    equipRepo(target);

    writeFileSync(
      join(target, '.mission-control/OVERVIEW.md'),
      '---\ntagline: Missing name\nstack:\n  - TS\nupdated: 2026-12-30\n---\n',
      'utf8',
    );
    writeFileSync(
      join(target, '.mission-control/PULSE.md'),
      '---\nstatus: bogus\nmilestone: M1\nupdated: 2026-12-30\n---\n',
      'utf8',
    );
    writeFileSync(
      join(target, '.mission-control/plans/02-bad.md'),
      '---\nid: [unclosed\n---\n',
      'utf8',
    );
    writeFileSync(
      join(target, '.mission-control/briefs/002-bad.md'),
      '---\nid: 002-bad\ntitle: Bad Brief\nstatus: ready\n---\n',
      'utf8',
    );

    const result = validateMissionControlRepo(target);
    expect(result.valid).toBe(false);
    expect(result.errorCount).toBeGreaterThanOrEqual(4);

    const byFile = new Map(result.files.map((f) => [f.file, f]));
    expect(byFile.get('.mission-control/OVERVIEW.md')?.valid).toBe(false);
    expect(byFile.get('.mission-control/PULSE.md')?.valid).toBe(false);
    expect(byFile.get('.mission-control/plans/02-bad.md')?.valid).toBe(false);
    expect(byFile.get('.mission-control/briefs/002-bad.md')?.valid).toBe(false);
  });

  it('fails cleanly when .mission-control/ or required files are missing', () => {
    const empty = makeTempDir();
    const missingDir = validateMissionControlRepo(empty);
    expect(missingDir.valid).toBe(false);
    expect(missingDir.errorCount).toBe(1);

    equipRepo(empty);
    unlinkSync(join(empty, '.mission-control/PULSE.md'));
    const missingPulse = validateMissionControlRepo(empty);
    expect(missingPulse.valid).toBe(false);
    expect(
      missingPulse.files.find((f) => f.file === '.mission-control/PULSE.md')?.valid,
    ).toBe(false);
  });
});

describe('auditRepoAssets', () => {
  it('reports missing assets and flips to existing once target_path exists on disk', () => {
    const target = makeTempDir();
    equipRepo(target);

    const initial = auditRepoAssets(target);
    expect(initial.assetsFileExists).toBe(true);
    expect(initial.parseValid).toBe(true);
    expect(initial.entries).toHaveLength(1);
    expect(initial.existingCount).toBe(0);
    expect(initial.missingCount).toBe(1);
    expect(initial.entries[0]?.existsOnDisk).toBe(false);

    const assetPath = join(target, initial.entries[0]!.target_path);
    mkdirSync(dirname(assetPath), { recursive: true });
    writeFileSync(assetPath, 'png-bytes', 'utf8');

    const after = auditRepoAssets(target);
    expect(after.existingCount).toBe(1);
    expect(after.missingCount).toBe(0);
    expect(after.entries[0]?.existsOnDisk).toBe(true);
  });
});
