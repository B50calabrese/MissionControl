import { join, relative, resolve } from 'node:path';
import chokidar, { type FSWatcher } from 'chokidar';
import { listGitRepoDirs } from './scanner.js';

export type RepoChangeCallback = (repoId: string, changedPath: string, event: string) => void;

export interface MissionControlWatcherOptions {
  baseCodeDir: string;
  debounceMs?: number;
  onRepoChanged: RepoChangeCallback;
}

export class MissionControlWatcher {
  private readonly baseCodeDir: string;
  private readonly debounceMs: number;
  private readonly onRepoChanged: RepoChangeCallback;
  private readonly watcher: FSWatcher;
  private readonly watchedMcDirs = new Map<string, string>();
  private readonly debounceTimers = new Map<string, NodeJS.Timeout>();

  constructor(options: MissionControlWatcherOptions) {
    this.baseCodeDir = resolve(options.baseCodeDir);
    this.debounceMs = options.debounceMs ?? 150;
    this.onRepoChanged = options.onRepoChanged;

    const initialRepos = listGitRepoDirs(this.baseCodeDir).filter((repo) => repo.optedIn);
    const initialDirs = initialRepos.map((repo) => {
      const mcDir = resolve(join(repo.path, '.mission-control'));
      this.watchedMcDirs.set(mcDir, repo.id);
      return mcDir;
    });

    this.watcher = chokidar.watch(initialDirs, {
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 50,
      },
    });

    const handleEvent = (event: string) => (filePath: string) => {
      this.scheduleChange(event, filePath);
    };

    this.watcher
      .on('add', handleEvent('add'))
      .on('change', handleEvent('change'))
      .on('unlink', handleEvent('unlink'));
  }

  addRepo(repoId: string, repoPath: string): void {
    const mcDir = resolve(join(repoPath, '.mission-control'));
    if (this.watchedMcDirs.has(mcDir)) {
      return;
    }
    this.watchedMcDirs.set(mcDir, repoId);
    this.watcher.add(mcDir);
  }

  private scheduleChange(event: string, filePath: string): void {
    const resolvedFile = resolve(filePath);
    let matchedRepoId: string | undefined;
    let matchedMcDir: string | undefined;

    for (const [mcDir, repoId] of this.watchedMcDirs.entries()) {
      const rel = relative(mcDir, resolvedFile);
      if (rel === '' || (!rel.startsWith('..') && !rel.startsWith('/'))) {
        matchedRepoId = repoId;
        matchedMcDir = mcDir;
        break;
      }
    }

    if (!matchedRepoId || !matchedMcDir) {
      return;
    }

    const existingTimer = this.debounceTimers.get(matchedRepoId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const relChangedPath = relative(matchedMcDir, resolvedFile) || '.';
    const repoId = matchedRepoId;

    const timer = setTimeout(() => {
      this.debounceTimers.delete(repoId);
      this.onRepoChanged(repoId, relChangedPath, event);
    }, this.debounceMs);

    this.debounceTimers.set(repoId, timer);
  }

  async close(): Promise<void> {
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();
    await this.watcher.close();
  }
}
