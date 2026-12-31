import type {
  AssetStatus,
  BriefStatus,
  ChecklistItem,
  EquipRepoResult,
  PlanStatus,
  PulseStatus,
  RepoValidationResult,
  ValidationDiagnostic,
} from '@mission-control/shared';

export interface RepoCounts {
  openBugs: number;
  totalBugs: number;
  openImprovements: number;
  exploreIdeas: number;
  missingAssets: number;
  unfulfilledAssets: number;
  readyBriefs: number;
  totalPlans: number;
  totalBriefs: number;
}

export interface RepoValidationSummary {
  valid: boolean;
  errorCount: number;
  warningCount: number;
}

export interface RepoSummary {
  id: string;
  name: string;
  path: string;
  status: PulseStatus | 'unknown';
  tagline: string;
  stack: string[];
  milestone: string;
  currentFocusSummary: string;
  updated: string;
  counts: RepoCounts;
  validation: RepoValidationSummary;
}

export interface UntrackedRepo {
  id: string;
  name: string;
  path: string;
}

export interface PortfolioResponse {
  baseCodeDir: string;
  scannedAt: string;
  optedIn: RepoSummary[];
  untracked: UntrackedRepo[];
}

export interface EnrichedAssetEntry {
  id: string;
  title: string;
  target_path: string;
  dimensions: string;
  style_notes: string;
  placeholder_wired: boolean;
  status: AssetStatus;
  notes: string;
  existsOnDisk: boolean;
}

export interface GlobalAssetItem extends EnrichedAssetEntry {
  repoId: string;
  repoName: string;
}

export interface GlobalAssetsResponse {
  scannedAt: string;
  totalCount: number;
  missingOnDiskCount: number;
  items: GlobalAssetItem[];
}

export interface PlanDetailItem {
  filename: string;
  id: string;
  title: string;
  status: PlanStatus;
  updated: string;
  body: string;
  diagnostics: ValidationDiagnostic[];
}

export interface BriefDetailItem {
  filename: string;
  id: string;
  title: string;
  status: BriefStatus;
  created: string;
  body: {
    goal: string;
    constraints: string;
    filesContext: string;
    doneCriteria: string;
  };
  rawBody: string;
  diagnostics: ValidationDiagnostic[];
}

export interface ChecklistDetailSection {
  exists: boolean;
  items: ChecklistItem[];
  rawBody: string;
  diagnostics: ValidationDiagnostic[];
}

export interface OverviewDetail {
  exists: boolean;
  name: string;
  tagline: string;
  stack: string[];
  updated: string;
  rawBody: string;
  diagnostics: ValidationDiagnostic[];
}

export interface PulseDetail {
  exists: boolean;
  status: PulseStatus | 'unknown';
  milestone: string;
  updated: string;
  currentFocus: string;
  blockers: string;
  recentRuns: string;
  rawBody: string;
  diagnostics: ValidationDiagnostic[];
}

export interface AssetsDetail {
  exists: boolean;
  entries: EnrichedAssetEntry[];
  rawBody: string;
  diagnostics: ValidationDiagnostic[];
}

export interface RepoDetail {
  summary: RepoSummary;
  overview: OverviewDetail;
  pulse: PulseDetail;
  bugs: ChecklistDetailSection;
  improvements: ChecklistDetailSection;
  explore: ChecklistDetailSection;
  assets: AssetsDetail;
  plans: PlanDetailItem[];
  briefs: BriefDetailItem[];
  validation: RepoValidationResult;
}

export interface EquipResponse {
  repoId: string;
  result: EquipRepoResult;
  hint: string;
}

export interface ConnectedEventPayload {
  baseCodeDir: string;
  timestamp: string;
}

export interface RepoUpdatedEventPayload {
  repoId: string;
  changedPath: string;
  event: string;
  timestamp: string;
}

export interface PortfolioUpdatedEventPayload {
  repoId: string;
  reason: 'equipped' | 'rescan';
  timestamp: string;
}

export type SseEventName = 'connected' | 'repo-updated' | 'portfolio-updated';

export type SseEventPayload =
  | ConnectedEventPayload
  | RepoUpdatedEventPayload
  | PortfolioUpdatedEventPayload;
