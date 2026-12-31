import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import {
  extractFrontmatter,
  parseAssets,
  parseBrief,
  parseChecklist,
  parseOverview,
  parsePlan,
  parsePulse,
  validateMissionControlRepo,
} from '@mission-control/shared';
import type {
  AssetsDetail,
  BriefDetailItem,
  ChecklistDetailSection,
  EnrichedAssetEntry,
  GlobalAssetItem,
  GlobalAssetsResponse,
  OverviewDetail,
  PlanDetailItem,
  PortfolioResponse,
  PulseDetail,
  RepoDetail,
  RepoSummary,
  UntrackedRepo,
} from './types.js';

export class RepoPathError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'RepoPathError';
    this.statusCode = statusCode;
  }
}

export function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export function isGitRepo(dirPath: string): boolean {
  return existsSync(join(dirPath, '.git'));
}

export function isOptedInRepo(dirPath: string): boolean {
  return isDirectory(join(dirPath, '.mission-control'));
}

export function resolveRepoPath(baseCodeDir: string, repoId: string): string {
  const resolvedBase = resolve(baseCodeDir);

  if (
    !repoId ||
    repoId.includes('\0') ||
    repoId.includes('/') ||
    repoId.includes('\\') ||
    repoId === '.' ||
    repoId === '..' ||
    repoId.includes('..')
  ) {
    throw new RepoPathError(`Invalid repository id "${repoId}".`, 400);
  }

  const candidate = resolve(resolvedBase, repoId);
  if (dirname(candidate) !== resolvedBase) {
    throw new RepoPathError(`Repository id "${repoId}" escapes base directory.`, 400);
  }

  if (!isDirectory(candidate)) {
    throw new RepoPathError(`Repository "${repoId}" not found.`, 404);
  }

  if (!isGitRepo(candidate)) {
    throw new RepoPathError(`Directory "${repoId}" is not a Git repository.`, 404);
  }

  return candidate;
}

function isConfinedPath(baseDir: string, targetPath: string): boolean {
  const rel = relative(baseDir, targetPath);
  return rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\') && !isAbsolute(rel);
}

function checkAssetExistsOnDisk(repoPath: string, targetPath: string): boolean {
  const trimmed = targetPath.trim();
  if (!trimmed) return false;
  const resolvedTarget = resolve(repoPath, trimmed);
  if (!isConfinedPath(repoPath, resolvedTarget)) {
    return false;
  }
  return existsSync(resolvedTarget);
}

function safeReadText(filePath: string): string | null {
  if (!existsSync(filePath)) return null;
  try {
    return readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function summarizeCurrentFocus(currentFocus: string): string {
  const lines = currentFocus
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return '';
  const first = lines[0] ?? '';
  return first.replace(/^[-*+]\s+/, '');
}

function readOverview(mcDir: string): OverviewDetail {
  const raw = safeReadText(join(mcDir, 'OVERVIEW.md'));
  if (raw === null) {
    return {
      exists: false,
      name: '',
      tagline: '',
      stack: [],
      updated: '',
      rawBody: '',
      diagnostics: [],
    };
  }
  const parsed = parseOverview(raw);
  const extracted = extractFrontmatter(raw);
  return {
    exists: true,
    name: parsed.data.frontmatter.name,
    tagline: parsed.data.frontmatter.tagline,
    stack: parsed.data.frontmatter.stack,
    updated: parsed.data.frontmatter.updated,
    rawBody: extracted.body.trim(),
    diagnostics: parsed.diagnostics,
  };
}

function readPulse(mcDir: string): PulseDetail {
  const raw = safeReadText(join(mcDir, 'PULSE.md'));
  if (raw === null) {
    return {
      exists: false,
      status: 'unknown',
      milestone: '',
      updated: '',
      currentFocus: '',
      blockers: '',
      recentRuns: '',
      rawBody: '',
      diagnostics: [],
    };
  }
  const parsed = parsePulse(raw);
  const extracted = extractFrontmatter(raw);
  const status = parsed.data.frontmatter.status || 'unknown';
  return {
    exists: true,
    status,
    milestone: parsed.data.frontmatter.milestone,
    updated: parsed.data.frontmatter.updated,
    currentFocus: parsed.data.body.currentFocus,
    blockers: parsed.data.body.blockers,
    recentRuns: parsed.data.body.recentRuns,
    rawBody: extracted.body.trim(),
    diagnostics: parsed.diagnostics,
  };
}

function readChecklist(
  mcDir: string,
  filename: string,
  kind: 'bugs' | 'improvements' | 'explore',
): ChecklistDetailSection {
  const raw = safeReadText(join(mcDir, filename));
  if (raw === null) {
    return {
      exists: false,
      items: [],
      rawBody: '',
      diagnostics: [],
    };
  }
  const parsed = parseChecklist(raw, kind);
  const extracted = extractFrontmatter(raw);
  return {
    exists: true,
    items: parsed.data.items.map(({ _raw: _ignored, ...rest }) => rest),
    rawBody: extracted.body.trim(),
    diagnostics: parsed.diagnostics,
  };
}

function readAssets(repoPath: string, mcDir: string): AssetsDetail {
  const raw = safeReadText(join(mcDir, 'ASSETS.md'));
  if (raw === null) {
    return {
      exists: false,
      entries: [],
      rawBody: '',
      diagnostics: [],
    };
  }
  const parsed = parseAssets(raw);
  const extracted = extractFrontmatter(raw);
  const entries: EnrichedAssetEntry[] = parsed.data.entries.map((entry) => ({
    id: entry.id,
    title: entry.title,
    target_path: entry.target_path,
    dimensions: entry.dimensions,
    style_notes: entry.style_notes,
    placeholder_wired: entry.placeholder_wired,
    status: entry.status,
    notes: entry.notes,
    existsOnDisk: checkAssetExistsOnDisk(repoPath, entry.target_path),
  }));
  return {
    exists: true,
    entries,
    rawBody: extracted.body.trim(),
    diagnostics: parsed.diagnostics,
  };
}

function readPlans(mcDir: string): PlanDetailItem[] {
  const plansDir = join(mcDir, 'plans');
  if (!isDirectory(plansDir)) return [];

  const filenames = readdirSync(plansDir)
    .filter((name) => name.endsWith('.md'))
    .sort();

  const items: PlanDetailItem[] = [];
  for (const filename of filenames) {
    const raw = safeReadText(join(plansDir, filename));
    if (raw === null) continue;
    const parsed = parsePlan(raw);
    items.push({
      filename,
      id: parsed.data.frontmatter.id || filename.replace(/\.md$/, ''),
      title: parsed.data.frontmatter.title || filename.replace(/\.md$/, ''),
      status: parsed.data.frontmatter.status,
      updated: parsed.data.frontmatter.updated,
      body: parsed.data.body.trim(),
      diagnostics: parsed.diagnostics,
    });
  }
  return items;
}

function readBriefs(mcDir: string): BriefDetailItem[] {
  const briefsDir = join(mcDir, 'briefs');
  if (!isDirectory(briefsDir)) return [];

  const filenames = readdirSync(briefsDir)
    .filter((name) => name.endsWith('.md'))
    .sort();

  const items: BriefDetailItem[] = [];
  for (const filename of filenames) {
    const raw = safeReadText(join(briefsDir, filename));
    if (raw === null) continue;
    const parsed = parseBrief(raw);
    const extracted = extractFrontmatter(raw);
    items.push({
      filename,
      id: parsed.data.frontmatter.id || filename.replace(/\.md$/, ''),
      title: parsed.data.frontmatter.title || filename.replace(/\.md$/, ''),
      status: parsed.data.frontmatter.status,
      created: parsed.data.frontmatter.created,
      body: parsed.data.body,
      rawBody: extracted.body.trim(),
      diagnostics: parsed.diagnostics,
    });
  }
  return items;
}

export function readRepoDetail(baseCodeDir: string, repoId: string): RepoDetail {
  const repoPath = resolveRepoPath(baseCodeDir, repoId);
  if (!isOptedInRepo(repoPath)) {
    throw new RepoPathError(`Repository "${repoId}" does not have a .mission-control/ directory.`, 404);
  }

  const mcDir = join(repoPath, '.mission-control');
  const overview = readOverview(mcDir);
  const pulse = readPulse(mcDir);
  const bugs = readChecklist(mcDir, 'BUGS.md', 'bugs');
  const improvements = readChecklist(mcDir, 'IMPROVEMENTS.md', 'improvements');
  const explore = readChecklist(mcDir, 'EXPLORE.md', 'explore');
  const assets = readAssets(repoPath, mcDir);
  const plans = readPlans(mcDir);
  const briefs = readBriefs(mcDir);
  const validation = validateMissionControlRepo(repoPath);

  const openBugs = bugs.items.filter((item) => !item.checked).length;
  const openImprovements = improvements.items.filter((item) => !item.checked).length;
  const exploreIdeas = explore.items.filter((item) => !item.checked).length;
  const missingAssets = assets.entries.filter((entry) => !entry.existsOnDisk).length;
  const unfulfilledAssets = assets.entries.filter(
    (entry) => entry.status !== 'done' || !entry.existsOnDisk,
  ).length;
  const readyBriefs = briefs.filter((brief) => brief.status === 'ready').length;

  const summary: RepoSummary = {
    id: repoId,
    name: overview.name || repoId,
    path: repoPath,
    status: pulse.status,
    tagline: overview.tagline,
    stack: overview.stack,
    milestone: pulse.milestone,
    currentFocusSummary: summarizeCurrentFocus(pulse.currentFocus),
    updated: pulse.updated || overview.updated,
    counts: {
      openBugs,
      totalBugs: bugs.items.length,
      openImprovements,
      exploreIdeas,
      missingAssets,
      unfulfilledAssets,
      readyBriefs,
      totalPlans: plans.length,
      totalBriefs: briefs.length,
    },
    validation: {
      valid: validation.valid,
      errorCount: validation.errorCount,
      warningCount: validation.warningCount,
    },
  };

  return {
    summary,
    overview,
    pulse,
    bugs,
    improvements,
    explore,
    assets,
    plans,
    briefs,
    validation,
  };
}

export function listGitRepoDirs(baseCodeDir: string): { id: string; path: string; optedIn: boolean }[] {
  const resolvedBase = resolve(baseCodeDir);
  if (!isDirectory(resolvedBase)) {
    return [];
  }

  const entries = readdirSync(resolvedBase, { withFileTypes: true });
  const repos: { id: string; path: string; optedIn: boolean }[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = join(resolvedBase, entry.name);
    if (!isDirectory(fullPath)) continue;
    if (!isGitRepo(fullPath)) continue;
    repos.push({
      id: entry.name,
      path: fullPath,
      optedIn: isOptedInRepo(fullPath),
    });
  }

  return repos.sort((a, b) => a.id.localeCompare(b.id));
}

export function scanPortfolio(baseCodeDir: string): PortfolioResponse {
  const resolvedBase = resolve(baseCodeDir);
  const repos = listGitRepoDirs(resolvedBase);
  const optedIn: RepoSummary[] = [];
  const untracked: UntrackedRepo[] = [];

  for (const repo of repos) {
    if (repo.optedIn) {
      const detail = readRepoDetail(resolvedBase, repo.id);
      optedIn.push(detail.summary);
    } else {
      untracked.push({
        id: repo.id,
        name: repo.id,
        path: repo.path,
      });
    }
  }

  return {
    baseCodeDir: resolvedBase,
    scannedAt: new Date().toISOString(),
    optedIn,
    untracked,
  };
}

export function scanGlobalAssets(baseCodeDir: string): GlobalAssetsResponse {
  const resolvedBase = resolve(baseCodeDir);
  const repos = listGitRepoDirs(resolvedBase).filter((repo) => repo.optedIn);
  const items: GlobalAssetItem[] = [];

  for (const repo of repos) {
    const detail = readRepoDetail(resolvedBase, repo.id);
    for (const entry of detail.assets.entries) {
      if (entry.status !== 'done' || !entry.existsOnDisk) {
        items.push({
          ...entry,
          repoId: detail.summary.id,
          repoName: detail.summary.name,
        });
      }
    }
  }

  const missingOnDiskCount = items.filter((item) => !item.existsOnDisk).length;

  return {
    scannedAt: new Date().toISOString(),
    totalCount: items.length,
    missingOnDiskCount,
    items,
  };
}
