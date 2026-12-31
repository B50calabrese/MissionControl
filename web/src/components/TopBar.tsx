import { FolderGit2, Image as ImageIcon, LayoutGrid, Radar, RefreshCw } from 'lucide-react';
import type { AppView, SseStatus } from '../types';

interface TopBarProps {
  view: AppView;
  onSelectView: (view: 'portfolio' | 'assets') => void;
  missingAssetCount: number;
  untrackedCount: number;
  onOpenUntracked: () => void;
  sseStatus: SseStatus;
  lastEventAt: string | null;
  onRefresh: () => void;
}

export function TopBar({
  view,
  onSelectView,
  missingAssetCount,
  untrackedCount,
  onOpenUntracked,
  sseStatus,
  lastEventAt,
  onRefresh,
}: TopBarProps) {
  const sseLabel =
    sseStatus === 'connected'
      ? 'Live'
      : sseStatus === 'connecting'
        ? 'Connecting'
        : 'Offline';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="brand" onClick={() => onSelectView('portfolio')} type="button">
          <span className="brand-icon">
            <Radar size={16} />
          </span>
          <span>Mission Control</span>
        </button>

        <nav className="topbar-nav" aria-label="Primary">
          <button
            type="button"
            className={`nav-btn ${view === 'portfolio' || view === 'repo' ? 'active' : ''}`}
            onClick={() => onSelectView('portfolio')}
          >
            <LayoutGrid size={15} />
            <span>Portfolio Board</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${view === 'assets' ? 'active' : ''}`}
            onClick={() => onSelectView('assets')}
          >
            <ImageIcon size={15} />
            <span>Global Asset Queue</span>
            {missingAssetCount > 0 && (
              <span className="count-pill danger">{missingAssetCount}</span>
            )}
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <div
          className="sse-indicator"
          title={lastEventAt ? `Last SSE event: ${new Date(lastEventAt).toLocaleTimeString()}` : 'Waiting for events'}
        >
          <span className={`sse-dot ${sseStatus}`} />
          <span>{sseLabel}</span>
        </div>

        <button type="button" className="btn" onClick={onOpenUntracked}>
          <FolderGit2 size={15} />
          <span>Untracked Repos</span>
          <span className="count-pill">{untrackedCount}</span>
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={onRefresh}
          title="Refresh now"
          aria-label="Refresh now"
        >
          <RefreshCw size={15} />
        </button>
      </div>
    </header>
  );
}
