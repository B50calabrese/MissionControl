import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
} from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_PLUGIN_ROOT = resolve(__dirname, '../../../plugin');
const DEFAULT_TEMPLATES_DIR = resolve(DEFAULT_PLUGIN_ROOT, 'templates');

const TOP_LEVEL_TEMPLATES = [
  'OVERVIEW.md',
  'PULSE.md',
  'BUGS.md',
  'IMPROVEMENTS.md',
  'EXPLORE.md',
  'ASSETS.md',
] as const;

const SUBDIR_TEMPLATES: readonly { dir: string; file: string }[] = [
  { dir: 'plans', file: '001-sample-plan.md' },
  { dir: 'briefs', file: '001-sample-brief.md' },
];

export interface EquipRepoOptions {
  templatesDir?: string;
  pluginRootDir?: string;
}

export interface EquipRepoResult {
  repoPath: string;
  created: string[];
  updated: string[];
  skipped: string[];
}

interface JsonConfigEntry {
  path: string;
  include_only?: string[];
  exclude?: string[];
  [key: string]: unknown;
}

interface JsonConfigFile {
  entries?: JsonConfigEntry[];
  inherits?: JsonConfigEntry[];
  [key: string]: unknown;
}

function toPosixPath(p: string): string {
  return p.split('\\').join('/');
}

function resolveWorkspaceOrAbsolute(repoPath: string, targetPath: string): string {
  const rel = relative(repoPath, targetPath);
  if (rel === '') {
    return '.';
  }
  if (!rel.startsWith('..') && !isAbsolute(rel)) {
    return toPosixPath(rel);
  }
  return targetPath;
}

function readJsonConfig(filePath: string): JsonConfigFile {
  const raw = readFileSync(filePath, 'utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON in "${filePath}": ${message}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Expected JSON object in "${filePath}".`);
  }
  const obj = parsed as JsonConfigFile;
  if (obj.entries !== undefined && !Array.isArray(obj.entries)) {
    throw new Error(`Expected "entries" to be an array in "${filePath}".`);
  }
  return obj;
}

function upsertJsonConfig(
  repoPath: string,
  relConfigPath: string,
  targetEntry: JsonConfigEntry,
  isEquivalent: (entry: JsonConfigEntry) => boolean,
  result: EquipRepoResult,
): void {
  const absConfigPath = join(repoPath, relConfigPath);
  if (!existsSync(absConfigPath)) {
    const payload: JsonConfigFile = { entries: [targetEntry] };
    writeFileSync(absConfigPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    result.created.push(relConfigPath);
    return;
  }

  const config = readJsonConfig(absConfigPath);
  const entries = config.entries ?? [];
  if (entries.some((entry) => isEquivalent(entry))) {
    result.skipped.push(relConfigPath);
    return;
  }

  config.entries = [...entries, targetEntry];
  writeFileSync(absConfigPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  result.updated.push(relConfigPath);
}

export function equipRepo(
  repoPath: string,
  options: EquipRepoOptions = {},
): EquipRepoResult {
  const resolvedRepoPath = resolve(repoPath);
  if (!existsSync(resolvedRepoPath) || !statSync(resolvedRepoPath).isDirectory()) {
    throw new Error(`Target repository path does not exist or is not a directory: "${resolvedRepoPath}"`);
  }

  const pluginRootDir = resolve(options.pluginRootDir ?? DEFAULT_PLUGIN_ROOT);
  const templatesDir = resolve(options.templatesDir ?? DEFAULT_TEMPLATES_DIR);
  if (!existsSync(templatesDir) || !statSync(templatesDir).isDirectory()) {
    throw new Error(`Templates directory not found: "${templatesDir}"`);
  }
  if (!existsSync(pluginRootDir) || !statSync(pluginRootDir).isDirectory()) {
    throw new Error(`Plugin root directory not found: "${pluginRootDir}"`);
  }

  const result: EquipRepoResult = {
    repoPath: resolvedRepoPath,
    created: [],
    updated: [],
    skipped: [],
  };

  const mcDir = join(resolvedRepoPath, '.mission-control');
  const plansDir = join(mcDir, 'plans');
  const briefsDir = join(mcDir, 'briefs');
  const agentsDir = join(resolvedRepoPath, '.agents');

  mkdirSync(plansDir, { recursive: true });
  mkdirSync(briefsDir, { recursive: true });
  mkdirSync(agentsDir, { recursive: true });

  for (const filename of TOP_LEVEL_TEMPLATES) {
    const src = join(templatesDir, filename);
    const relDest = `.mission-control/${filename}`;
    const dest = join(resolvedRepoPath, relDest);
    if (existsSync(dest)) {
      result.skipped.push(relDest);
      continue;
    }
    copyFileSync(src, dest);
    result.created.push(relDest);
  }

  for (const { dir, file } of SUBDIR_TEMPLATES) {
    const targetDir = join(mcDir, dir);
    const hasMarkdown = readdirSync(targetDir).some((name) => name.endsWith('.md'));
    const relDest = `.mission-control/${dir}/${file}`;
    if (hasMarkdown) {
      result.skipped.push(relDest);
      continue;
    }
    copyFileSync(join(templatesDir, dir, file), join(targetDir, file));
    result.created.push(relDest);
  }

  const pluginsParentDir = dirname(pluginRootDir);
  const pluginDirName = basename(pluginRootDir);
  const pluginsEntryPath = resolveWorkspaceOrAbsolute(resolvedRepoPath, pluginsParentDir);
  const pluginsEntry: JsonConfigEntry = {
    path: pluginsEntryPath,
    include_only: [pluginDirName],
  };

  upsertJsonConfig(
    resolvedRepoPath,
    '.agents/plugins.json',
    pluginsEntry,
    (entry) =>
      (entry.path === pluginsEntryPath &&
        Array.isArray(entry.include_only) &&
        entry.include_only.includes(pluginDirName)) ||
      entry.path === pluginRootDir,
    result,
  );

  const rulesDir = join(pluginRootDir, 'rules');
  const rulesEntryPath = resolveWorkspaceOrAbsolute(resolvedRepoPath, rulesDir);
  const rulesEntry: JsonConfigEntry = { path: rulesEntryPath };

  upsertJsonConfig(
    resolvedRepoPath,
    '.agents/rules.json',
    rulesEntry,
    (entry) => entry.path === rulesEntryPath || entry.path === rulesDir,
    result,
  );

  return result;
}
