import { AlertTriangle } from 'lucide-react';
import type { RepoSummary } from '../types';
import { StatusBadge } from './StatusBadge';

interface RepoCardProps {
  repo: RepoSummary;
  onOpen: (repoId: string) => void;
}

export function RepoCard({ repo, onOpen }: RepoCardProps) {
  const issueCount = repo.validation.errorCount + repo.validation.warningCount;

  return (
    <button type="button" className="repo-card" onClick={() => onOpen(repo.id)}>
      <div className="repo-card-header">
        <div>
          <div className="repo-card-title-row">
            <h3 className="repo-card-name">{repo.name}</h3>
            {issueCount > 0 && (
              <span
                className="validation-warn-badge"
                title={`${repo.validation.errorCount} error(s), ${repo.validation.warningCount} warning(s)`}
              >
                <AlertTriangle size={12} />
                {issueCount}
              </span>
            )}
          </div>
          <p className="repo-card-tagline">{repo.tagline || 'No tagline set in OVERVIEW.md'}</p>
        </div>
        <StatusBadge status={repo.status} />
      </div>

      <div className="repo-card-focus">
        <div className="repo-card-focus-label">Current Milestone &amp; Focus</div>
        <div className="repo-card-milestone">{repo.milestone || 'No milestone set'}</div>
        {repo.currentFocusSummary && (
          <div className="repo-card-focus-snippet">{repo.currentFocusSummary}</div>
        )}
      </div>

      <div className="repo-card-metrics">
        <div className="metric-chip">
          <div className={`metric-value ${repo.counts.openBugs > 0 ? 'warn' : ''}`}>
            {repo.counts.openBugs}
          </div>
          <div className="metric-label">Open bugs</div>
        </div>
        <div className="metric-chip">
          <div className={`metric-value ${repo.counts.missingAssets > 0 ? 'danger' : ''}`}>
            {repo.counts.missingAssets}
          </div>
          <div className="metric-label">Missing assets</div>
        </div>
        <div className="metric-chip">
          <div className={`metric-value ${repo.counts.readyBriefs > 0 ? 'accent' : ''}`}>
            {repo.counts.readyBriefs}
          </div>
          <div className="metric-label">Ready briefs</div>
        </div>
      </div>

      <div className="repo-card-footer">
        <div className="stack-list">
          {repo.stack.slice(0, 4).map((item) => (
            <span key={item} className="stack-tag">
              {item}
            </span>
          ))}
          {repo.stack.length > 4 && (
            <span className="stack-tag">+{repo.stack.length - 4}</span>
          )}
        </div>
        {repo.updated && <span className="mono-muted">{repo.updated}</span>}
      </div>
    </button>
  );
}
