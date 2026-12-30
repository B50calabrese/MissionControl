import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseAssets } from '../parsers/assets.js';
import { parseBrief } from '../parsers/brief.js';
import { parseChecklist } from '../parsers/checklist.js';
import { parseOverview } from '../parsers/overview.js';
import { parsePlan } from '../parsers/plan.js';
import { parsePulse } from '../parsers/pulse.js';
import type { ParseResult, ValidationDiagnostic } from '../types.js';

export interface FileValidationReport {
  file: string;
  valid: boolean;
  diagnostics: ValidationDiagnostic[];
}

export interface RepoValidationResult {
  repoPath: string;
  valid: boolean;
  files: FileValidationReport[];
  errorCount: number;
  warningCount: number;
}

function finalizeReport(file: string, result: ParseResult<unknown>): FileValidationReport {
  return {
    file,
    valid: result.valid,
    diagnostics: result.diagnostics,
  };
}

function validateDirectoryMarkdown(
  mcDir: string,
  subDir: 'plans' | 'briefs',
  parser: (raw: string) => ParseResult<unknown>,
  reports: FileValidationReport[],
): void {
  const absDir = join(mcDir, subDir);
  if (!existsSync(absDir) || !statSync(absDir).isDirectory()) {
    return;
  }
  const files = readdirSync(absDir)
    .filter((name) => name.endsWith('.md'))
    .sort();
  for (const name of files) {
    const raw = readFileSync(join(absDir, name), 'utf8');
    reports.push(finalizeReport(`.mission-control/${subDir}/${name}`, parser(raw)));
  }
}

export function validateMissionControlRepo(repoPath: string): RepoValidationResult {
  const resolvedRepoPath = resolve(repoPath);
  const mcDir = join(resolvedRepoPath, '.mission-control');

  if (!existsSync(mcDir) || !statSync(mcDir).isDirectory()) {
    return {
      repoPath: resolvedRepoPath,
      valid: false,
      files: [
        {
          file: '.mission-control/',
          valid: false,
          diagnostics: [
            {
              severity: 'error',
              code: 'MISSING_MISSION_CONTROL_DIR',
              message: `Directory ".mission-control/" not found in "${resolvedRepoPath}".`,
            },
          ],
        },
      ],
      errorCount: 1,
      warningCount: 0,
    };
  }

  const reports: FileValidationReport[] = [];

  const requiredFiles: readonly {
    name: string;
    parse: (raw: string) => ParseResult<unknown>;
  }[] = [
    { name: 'OVERVIEW.md', parse: parseOverview },
    { name: 'PULSE.md', parse: parsePulse },
  ];

  for (const { name, parse } of requiredFiles) {
    const relPath = `.mission-control/${name}`;
    const absPath = join(mcDir, name);
    if (!existsSync(absPath)) {
      reports.push({
        file: relPath,
        valid: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'MISSING_REQUIRED_FILE',
            message: `Required file "${relPath}" is missing.`,
          },
        ],
      });
      continue;
    }
    reports.push(finalizeReport(relPath, parse(readFileSync(absPath, 'utf8'))));
  }

  const optionalFiles: readonly {
    name: string;
    parse: (raw: string) => ParseResult<unknown>;
  }[] = [
    { name: 'BUGS.md', parse: (raw) => parseChecklist(raw, 'bugs') },
    { name: 'IMPROVEMENTS.md', parse: (raw) => parseChecklist(raw, 'improvements') },
    { name: 'EXPLORE.md', parse: (raw) => parseChecklist(raw, 'explore') },
    { name: 'ASSETS.md', parse: parseAssets },
  ];

  for (const { name, parse } of optionalFiles) {
    const absPath = join(mcDir, name);
    if (!existsSync(absPath)) {
      continue;
    }
    reports.push(
      finalizeReport(`.mission-control/${name}`, parse(readFileSync(absPath, 'utf8'))),
    );
  }

  validateDirectoryMarkdown(mcDir, 'plans', parsePlan, reports);
  validateDirectoryMarkdown(mcDir, 'briefs', parseBrief, reports);

  let errorCount = 0;
  let warningCount = 0;
  for (const report of reports) {
    for (const d of report.diagnostics) {
      if (d.severity === 'error') {
        errorCount += 1;
      } else {
        warningCount += 1;
      }
    }
  }

  return {
    repoPath: resolvedRepoPath,
    valid: errorCount === 0,
    files: reports,
    errorCount,
    warningCount,
  };
}
