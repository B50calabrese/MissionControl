import { CheckCircle2, XCircle } from 'lucide-react';
import type { AssetsDetail } from '../../types';
import { MarkdownView } from '../MarkdownView';
import { StatusBadge } from '../StatusBadge';

interface AssetsTabProps {
  assets: AssetsDetail;
}

export function AssetsTab({ assets }: AssetsTabProps) {
  if (!assets.exists) {
    return (
      <div className="empty-state">
        <h3>Missing ASSETS.md</h3>
        <p>Add <code>.mission-control/ASSETS.md</code> to track asset requests and disk status.</p>
      </div>
    );
  }

  if (assets.entries.length === 0) {
    return (
      <div className="empty-state">
        <h3>No assets tracked</h3>
        <p>Log missing or requested visual/audio assets in <code>.mission-control/ASSETS.md</code>.</p>
      </div>
    );
  }

  return (
    <div className="asset-grid">
      {assets.entries.map((entry) => (
        <div key={entry.id} className={`asset-card ${entry.existsOnDisk ? '' : 'missing'}`}>
          <div className="asset-card-header">
            <div>
              <h3 style={{ margin: 0, fontSize: 15 }}>{entry.title || entry.id}</h3>
              <div className="mono-muted">{entry.id}</div>
            </div>
            <StatusBadge status={entry.status} />
          </div>

          <div className="asset-kv">
            <span className="asset-k">Target path</span>
            <span className="asset-v">
              <code>{entry.target_path || '—'}</code>
            </span>

            <span className="asset-k">On disk</span>
            <span className="asset-v">
              {entry.existsOnDisk ? (
                <span className="badge badge-emerald">
                  <CheckCircle2 size={12} />
                  Exists
                </span>
              ) : (
                <span className="badge badge-rose">
                  <XCircle size={12} />
                  Missing
                </span>
              )}
            </span>

            <span className="asset-k">Dimensions</span>
            <span className="asset-v">{entry.dimensions || '—'}</span>

            <span className="asset-k">Placeholder</span>
            <span className="asset-v">{entry.placeholder_wired ? 'Wired' : 'Not wired'}</span>

            {entry.style_notes && (
              <>
                <span className="asset-k">Style notes</span>
                <span className="asset-v" style={{ color: 'var(--text-secondary)' }}>
                  {entry.style_notes}
                </span>
              </>
            )}
          </div>

          {entry.notes && (
            <div
              style={{
                paddingTop: 10,
                borderTop: '1px solid var(--border-subtle)',
                fontSize: 13,
              }}
            >
              <MarkdownView content={entry.notes} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
