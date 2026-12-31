import { useState } from 'react';
import { CheckCircle2, FolderPlus, X } from 'lucide-react';
import type { EquipResponse, UntrackedRepo } from '../types';

interface UntrackedDrawerProps {
  open: boolean;
  onClose: () => void;
  repos: UntrackedRepo[];
  baseCodeDir: string;
  onEquipRepo: (repoId: string) => Promise<EquipResponse>;
}

export function UntrackedDrawer({
  open,
  onClose,
  repos,
  baseCodeDir,
  onEquipRepo,
}: UntrackedDrawerProps) {
  const [equippingId, setEquippingId] = useState<string | null>(null);
  const [lastEquipped, setLastEquipped] = useState<EquipResponse | null>(null);
  const [equipError, setEquipError] = useState<string | null>(null);

  if (!open) return null;

  const handleEquip = async (repoId: string) => {
    setEquippingId(repoId);
    setEquipError(null);
    try {
      const response = await onEquipRepo(repoId);
      setLastEquipped(response);
    } catch (err) {
      setEquipError(err instanceof Error ? err.message : `Failed to equip "${repoId}".`);
    } finally {
      setEquippingId(null);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Untracked repositories"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>Untracked Repositories</h2>
            <div className="mono-muted">{baseCodeDir}</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {equipError && <div className="error-banner">{equipError}</div>}

          {lastEquipped && (
            <div className="info-banner">
              <CheckCircle2 size={18} style={{ color: 'var(--emerald)', flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>
                  Equipped <code>{lastEquipped.repoId}</code>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Created {lastEquipped.result.created.length} file
                  {lastEquipped.result.created.length === 1 ? '' : 's'}. Next, run the{' '}
                  <code>bootstrap-mission-control</code> skill inside that repository to populate{' '}
                  <code>OVERVIEW.md</code>, <code>PULSE.md</code>, and existing docs.
                </div>
              </div>
            </div>
          )}

          {repos.length === 0 ? (
            <div className="empty-state">
              <h3>All Git repos are tracked</h3>
              <p>Every Git repository in this directory already has a <code>.mission-control/</code> folder.</p>
            </div>
          ) : (
            repos.map((repo) => (
              <div key={repo.id} className="untracked-item">
                <div className="untracked-info">
                  <div className="untracked-name">{repo.name}</div>
                  <div className="untracked-path" title={repo.path}>
                    {repo.path}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={equippingId === repo.id}
                  onClick={() => void handleEquip(repo.id)}
                >
                  <FolderPlus size={14} />
                  <span>{equippingId === repo.id ? 'Equipping...' : 'Equip Repo'}</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
