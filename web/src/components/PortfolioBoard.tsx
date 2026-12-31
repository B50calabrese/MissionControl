import type { PortfolioResponse } from '../types';
import { RepoCard } from './RepoCard';

interface PortfolioBoardProps {
  portfolio: PortfolioResponse | null;
  loading: boolean;
  onOpenRepo: (repoId: string) => void;
  onOpenUntracked: () => void;
}

export function PortfolioBoard({
  portfolio,
  loading,
  onOpenRepo,
  onOpenUntracked,
}: PortfolioBoardProps) {
  const optedIn = portfolio?.optedIn ?? [];
  const untrackedCount = portfolio?.untracked.length ?? 0;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Portfolio Board</h1>
          <p className="page-subtitle">
            {portfolio ? (
              <>
                Tracking <strong>{optedIn.length}</strong> opted-in repo
                {optedIn.length === 1 ? '' : 's'} in{' '}
                <code className="mono-muted">{portfolio.baseCodeDir}</code>
              </>
            ) : (
              'Scanning base code directory...'
            )}
          </p>
        </div>
        {portfolio && (
          <span className="mono-muted">
            Last scan {new Date(portfolio.scannedAt).toLocaleTimeString()}
          </span>
        )}
      </div>

      {loading && !portfolio ? (
        <div className="empty-state">Loading portfolio...</div>
      ) : optedIn.length === 0 ? (
        <div className="empty-state">
          <h3>No opted-in repositories yet</h3>
          <p>
            Equip a Git repository with <code>.mission-control/</code> to start tracking it here.
          </p>
          {untrackedCount > 0 && (
            <button type="button" className="btn btn-primary" onClick={onOpenUntracked}>
              Browse {untrackedCount} untracked repo{untrackedCount === 1 ? '' : 's'}
            </button>
          )}
        </div>
      ) : (
        <div className="repo-grid">
          {optedIn.map((repo) => (
            <RepoCard key={repo.id} repo={repo} onOpen={onOpenRepo} />
          ))}
        </div>
      )}
    </section>
  );
}
