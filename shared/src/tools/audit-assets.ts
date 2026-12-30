import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseAssets } from '../parsers/assets.js';
import type { AssetStatus, ValidationDiagnostic } from '../types.js';

export interface AssetAuditEntry {
  id: string;
  title: string;
  target_path: string;
  status: AssetStatus;
  placeholder_wired: boolean;
  existsOnDisk: boolean;
}

export interface AssetAuditResult {
  repoPath: string;
  assetsFileExists: boolean;
  parseValid: boolean;
  diagnostics: ValidationDiagnostic[];
  entries: AssetAuditEntry[];
  existingCount: number;
  missingCount: number;
}

export function auditRepoAssets(repoPath: string): AssetAuditResult {
  const resolvedRepoPath = resolve(repoPath);
  const assetsPath = join(resolvedRepoPath, '.mission-control', 'ASSETS.md');

  if (!existsSync(assetsPath)) {
    return {
      repoPath: resolvedRepoPath,
      assetsFileExists: false,
      parseValid: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'MISSING_ASSETS_FILE',
          message: `File ".mission-control/ASSETS.md" not found in "${resolvedRepoPath}".`,
        },
      ],
      entries: [],
      existingCount: 0,
      missingCount: 0,
    };
  }

  const raw = readFileSync(assetsPath, 'utf8');
  const parsed = parseAssets(raw);

  const entries: AssetAuditEntry[] = parsed.data.entries.map((entry) => {
    const trimmedTarget = entry.target_path.trim();
    const existsOnDisk =
      trimmedTarget.length > 0 && existsSync(resolve(resolvedRepoPath, trimmedTarget));
    return {
      id: entry.id,
      title: entry.title,
      target_path: entry.target_path,
      status: entry.status,
      placeholder_wired: entry.placeholder_wired,
      existsOnDisk,
    };
  });

  const existingCount = entries.filter((e) => e.existsOnDisk).length;
  const missingCount = entries.length - existingCount;

  return {
    repoPath: resolvedRepoPath,
    assetsFileExists: true,
    parseValid: parsed.valid,
    diagnostics: parsed.diagnostics,
    entries,
    existingCount,
    missingCount,
  };
}
