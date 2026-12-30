export type DiagnosticSeverity = 'error' | 'warning';

export interface ValidationDiagnostic {
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  field?: string;
  line?: number;
}

export interface ParseResult<T> {
  data: T;
  diagnostics: ValidationDiagnostic[];
  valid: boolean;
}

export interface MarkdownSection {
  heading: string;
  level: number;
  rawHeading: string;
  content: string;
}

export interface RawFrontmatterMeta {
  rawYaml?: string;
  hasFrontmatter: boolean;
  eol: '\n' | '\r\n';
}

export const PULSE_STATUSES = [
  'active',
  'paused',
  'maintenance',
  'blocked',
] as const;
export type PulseStatus = (typeof PULSE_STATUSES)[number];

export const ASSET_STATUSES = ['requested', 'in-progress', 'done'] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export const PLAN_STATUSES = [
  'draft',
  'active',
  'completed',
  'archived',
] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const BRIEF_STATUSES = [
  'draft',
  'ready',
  'in-progress',
  'done',
] as const;
export type BriefStatus = (typeof BRIEF_STATUSES)[number];

export interface OverviewFrontmatter {
  name: string;
  tagline: string;
  stack: string[];
  updated: string;
}

export interface OverviewBody {
  purpose: string;
  corePillars: string;
  keyEntryPoints: string;
}

export interface OverviewDocument {
  kind: 'overview';
  frontmatter: OverviewFrontmatter;
  extraFrontmatter: Record<string, unknown>;
  body: OverviewBody;
  preamble: string;
  sections: MarkdownSection[];
  _meta: RawFrontmatterMeta;
}

export interface PulseFrontmatter {
  status: PulseStatus;
  milestone: string;
  updated: string;
}

export interface PulseBody {
  currentFocus: string;
  blockers: string;
  recentRuns: string;
}

export interface PulseDocument {
  kind: 'pulse';
  frontmatter: PulseFrontmatter;
  extraFrontmatter: Record<string, unknown>;
  body: PulseBody;
  preamble: string;
  sections: MarkdownSection[];
  _meta: RawFrontmatterMeta;
}

export type ChecklistKind = 'bugs' | 'improvements' | 'explore';

export interface ChecklistItemRaw {
  rawBlock: string;
  indent: string;
  marker: string;
  originalChecked: boolean;
  originalTags: string[];
  originalText: string;
  originalNotes: string[];
}

export interface ChecklistItem {
  checked: boolean;
  tags: string[];
  text: string;
  notes: string[];
  section?: string;
  line?: number;
  _raw?: ChecklistItemRaw;
}

export interface NewChecklistItem {
  checked?: boolean;
  tags?: string[];
  text: string;
  notes?: string[];
}

export type ChecklistBlock =
  | { type: 'raw'; content: string }
  | { type: 'item'; item: ChecklistItem };

export interface ChecklistDocument {
  kind: ChecklistKind;
  frontmatter?: Record<string, unknown>;
  items: ChecklistItem[];
  _blocks: ChecklistBlock[];
  _meta: RawFrontmatterMeta;
}

export interface AssetEntryRaw {
  rawSection: string;
  headingLine: string;
  snapshot: string;
}

export interface AssetEntry {
  id: string;
  title: string;
  target_path: string;
  dimensions: string;
  style_notes: string;
  placeholder_wired: boolean;
  status: AssetStatus;
  notes: string;
  _raw?: AssetEntryRaw;
}

export type AssetsBlock =
  | { type: 'raw'; content: string }
  | { type: 'asset'; entry: AssetEntry };

export interface AssetsDocument {
  kind: 'assets';
  frontmatter?: Record<string, unknown>;
  preamble: string;
  entries: AssetEntry[];
  _blocks: AssetsBlock[];
  _meta: RawFrontmatterMeta;
}

export interface PlanFrontmatter {
  id: string;
  title: string;
  status: PlanStatus;
  updated: string;
}

export interface PlanDocument {
  kind: 'plan';
  frontmatter: PlanFrontmatter;
  extraFrontmatter: Record<string, unknown>;
  body: string;
  _meta: RawFrontmatterMeta;
}

export interface BriefFrontmatter {
  id: string;
  title: string;
  status: BriefStatus;
  created: string;
}

export interface BriefBody {
  goal: string;
  constraints: string;
  filesContext: string;
  doneCriteria: string;
}

export interface BriefDocument {
  kind: 'brief';
  frontmatter: BriefFrontmatter;
  extraFrontmatter: Record<string, unknown>;
  body: BriefBody;
  preamble: string;
  sections: MarkdownSection[];
  _meta: RawFrontmatterMeta;
}

export type MissionControlDocument =
  | OverviewDocument
  | PulseDocument
  | ChecklistDocument
  | AssetsDocument
  | PlanDocument
  | BriefDocument;
