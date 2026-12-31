import type { PulseDetail } from '../../types';
import { MarkdownView } from '../MarkdownView';
import { StatusBadge } from '../StatusBadge';

interface PulseTabProps {
  pulse: PulseDetail;
}

export function PulseTab({ pulse }: PulseTabProps) {
  if (!pulse.exists) {
    return (
      <div className="empty-state">
        <h3>Missing PULSE.md</h3>
        <p>Add <code>.mission-control/PULSE.md</code> to track live status and recent runs.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="meta-strip">
        <div className="meta-item">
          <span className="meta-label">Status</span>
          <div>
            <StatusBadge status={pulse.status} />
          </div>
        </div>
        <div className="meta-item" style={{ flex: '1 1 260px' }}>
          <span className="meta-label">Milestone</span>
          <span className="meta-value">{pulse.milestone || '—'}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Updated</span>
          <span className="meta-value mono-muted">{pulse.updated || '—'}</span>
        </div>
      </div>

      <div className="pulse-grid">
        <div className="panel">
          <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>Current Focus</h3>
          <MarkdownView content={pulse.currentFocus} emptyText="No active focus items." />
        </div>
        <div className="panel">
          <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>Blockers</h3>
          <MarkdownView content={pulse.blockers} emptyText="No blockers reported." />
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>Recent Runs</h3>
        <MarkdownView content={pulse.recentRuns} emptyText="No recent runs logged." />
      </div>
    </div>
  );
}
