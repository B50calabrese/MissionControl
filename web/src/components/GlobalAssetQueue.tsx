import { CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import type { GlobalAssetsResponse } from '../types';
import { StatusBadge } from './StatusBadge';

interface GlobalAssetQueueProps {
  data: GlobalAssetsResponse | null;
  loading: boolean;
  onOpenRepoAssets: (repoId: string) => void;
}

export function GlobalAssetQueue({ data, loading, onOpenRepoAssets }: GlobalAssetQueueProps) {
  const items = data?.items ?? [];

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Global Asset Queue</h1>
          <p className="page-subtitle">
            {data ? (
              <>
                <strong>{data.totalCount}</strong> unfulfilled request
                {data.totalCount === 1 ? '' : 's'} across opted-in repos (
                <strong>{data.missingOnDiskCount}</strong> missing on disk)
              </>
            ) : (
              'Scanning ASSETS.md files...'
            )}
          </p>
        </div>
        {data && (
          <span className="mono-muted">
            Last scan {new Date(data.scannedAt).toLocaleTimeString()}
          </span>
        )}
      </div>

      {loading && !data ? (
        <div className="empty-state">Loading global asset queue...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h3>All assets are fulfilled</h3>
          <p>No pending or missing asset requests found across opted-in repositories.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Repo</th>
                <th>Asset</th>
                <th>Target Path</th>
                <th>Dimensions</th>
                <th>Disk Status</th>
                <th>Status</th>
                <th>Style Notes</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={`${item.repoId}:${item.id}`}>
                  <td>
                    <button
                      type="button"
                      className="repo-link-btn"
                      onClick={() => onOpenRepoAssets(item.repoId)}
                    >
                      <span>{item.repoName}</span>
                      <ExternalLink size={12} />
                    </button>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.title || item.id}</div>
                    <div className="mono-muted">{item.id}</div>
                  </td>
                  <td>
                    <code>{item.target_path || '—'}</code>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{item.dimensions || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {item.existsOnDisk ? (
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
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td style={{ maxWidth: 320, color: 'var(--text-secondary)' }}>
                    {item.style_notes || item.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
