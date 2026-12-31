import type { OverviewDetail } from '../../types';
import { MarkdownView } from '../MarkdownView';

interface OverviewTabProps {
  overview: OverviewDetail;
}

export function OverviewTab({ overview }: OverviewTabProps) {
  if (!overview.exists) {
    return (
      <div className="empty-state">
        <h3>Missing OVERVIEW.md</h3>
        <p>Add <code>.mission-control/OVERVIEW.md</code> to display project overview details.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="meta-strip">
        <div className="meta-item" style={{ flex: '1 1 280px' }}>
          <span className="meta-label">Tagline</span>
          <span className="meta-value">{overview.tagline || '—'}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Updated</span>
          <span className="meta-value mono-muted">{overview.updated || '—'}</span>
        </div>
        {overview.stack.length > 0 && (
          <div className="meta-item">
            <span className="meta-label">Stack</span>
            <div className="stack-list">
              {overview.stack.map((tech) => (
                <span key={tech} className="stack-tag">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="panel">
        <MarkdownView content={overview.rawBody} emptyText="No overview body content yet." />
      </div>
    </div>
  );
}
