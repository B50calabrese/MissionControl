import { createApp } from './app.js';
import { getServerConfig } from './config.js';
import { SseHub } from './sse.js';
import { MissionControlWatcher } from './watcher.js';

export { createApp } from './app.js';
export { getServerConfig } from './config.js';
export {
  isGitRepo,
  isOptedInRepo,
  readRepoDetail,
  RepoPathError,
  resolveRepoPath,
  scanGlobalAssets,
  scanPortfolio,
} from './scanner.js';
export { SseHub } from './sse.js';
export { MissionControlWatcher } from './watcher.js';
export * from './types.js';

function main(): void {
  const { baseCodeDir, port } = getServerConfig();
  const sseHub = new SseHub();
  const watcher = new MissionControlWatcher({
    baseCodeDir,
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
  const server = app.listen(port, () => {
    console.log(`Mission Control server listening on http://localhost:${port}`);
    console.log(`Watching BASE_CODE_DIR: ${baseCodeDir}`);
  });

  const shutdown = async () => {
    sseHub.close();
    await watcher.close();
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

main();
