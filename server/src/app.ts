import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { equipRepo } from '@mission-control/shared';
import {
  readRepoDetail,
  RepoPathError,
  resolveRepoPath,
  scanGlobalAssets,
  scanPortfolio,
} from './scanner.js';
import type { SseHub } from './sse.js';
import type { EquipResponse } from './types.js';
import type { MissionControlWatcher } from './watcher.js';

export interface CreateAppOptions {
  baseCodeDir: string;
  watcher: MissionControlWatcher;
  sseHub: SseHub;
}

function getRepoIdParam(req: Request): string {
  const raw = req.params.repoId;
  if (typeof raw !== 'string') {
    throw new RepoPathError('Invalid repository id.', 400);
  }
  return raw;
}

export function createApp(options: CreateAppOptions): Express {
  const { baseCodeDir, watcher, sseHub } = options;
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      baseCodeDir,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/portfolio', (_req: Request, res: Response) => {
    res.json(scanPortfolio(baseCodeDir));
  });

  app.get('/api/repos/:repoId', (req: Request, res: Response, next: NextFunction) => {
    try {
      const repoId = getRepoIdParam(req);
      const detail = readRepoDetail(baseCodeDir, repoId);
      res.json(detail);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/assets', (_req: Request, res: Response) => {
    res.json(scanGlobalAssets(baseCodeDir));
  });

  app.post('/api/repos/:repoId/equip', (req: Request, res: Response, next: NextFunction) => {
    try {
      const repoId = getRepoIdParam(req);
      const repoPath = resolveRepoPath(baseCodeDir, repoId);
      const result = equipRepo(repoPath);

      watcher.addRepo(repoId, repoPath);
      sseHub.broadcast('portfolio-updated', {
        repoId,
        reason: 'equipped',
        timestamp: new Date().toISOString(),
      });

      const response: EquipResponse = {
        repoId,
        result,
        hint: `Equipped "${repoId}" with .mission-control/ templates and Antigravity config. Next, open the repo in Antigravity and run the bootstrap-mission-control skill to populate OVERVIEW.md, PULSE.md, and existing docs.`,
      };
      res.json(response);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/events', (req: Request, res: Response) => {
    sseHub.addClient(req, res, baseCodeDir);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof RepoPathError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  return app;
}
