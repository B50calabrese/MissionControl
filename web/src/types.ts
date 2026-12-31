export type PulseStatus = 'active' | 'paused' | 'maintenance' | 'blocked';
export type AssetStatus = 'requested' | 'in-progress' | 'done';
export type PlanStatus = 'draft' | 'active' | 'completed' | 'archived';
export type BriefStatus = 'draft' | 'ready' | 'in-progress' | 'done';
export type DiagnosticSeverity = 'error' | 'warning';

export interface ValidationDiagnostic {
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  field?: string;
  line?: number;
}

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

export interface ChecklistItem {
  checked: boolean;
  tags: string[];
  text: string;
  notes: string[];
  section?: string;
  line?: number;
}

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

export interface EquipRepoResult {
  repoPath: string;
  created: string[];
  updated: string[];
  skipped: string[];
}

export interface EquipResponse {
  repoId: string;
  result: EquipRepoResult;
  hint: string;
}

export type DetailTab =
  | 'overview'
  | 'pulse'
  | 'plans'
  | 'bugs'
  | 'improvements'
  | 'explore'
  | 'assets'
  | 'briefs';

export type AppView = 'portfolio' | 'assets' | 'repo';
export type SseStatus = 'connecting' | 'connected' | 'disconnected';
