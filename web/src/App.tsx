import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { GlobalAssetQueue } from './components/GlobalAssetQueue';
import { PortfolioBoard } from './components/PortfolioBoard';
import { RepoDetailView } from './components/RepoDetail';
import { TopBar } from './components/TopBar';
import { UntrackedDrawer } from './components/UntrackedDrawer';
import { useMissionControl } from './hooks/useMissionControl';
import type { AppView, DetailTab } from './types';

export function App() {
  const {
    portfolio,
    globalAssets,
    repoDetail,
    loadingPortfolio,
    loadingRepo,
    error,
    sseStatus,
    lastEventAt,
    selectRepo,
    refreshAll,
    equipRepo,
  } = useMissionControl();

  const [view, setView] = useState<AppView>('portfolio');
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelectView = (nextView: 'portfolio' | 'assets') => {
    setView(nextView);
    if (nextView === 'portfolio') {
      selectRepo(null);
    }
  };

  const handleOpenRepo = (repoId: string, tab: DetailTab = 'overview') => {
    setActiveTab(tab);
    selectRepo(repoId);
    setView('repo');
  };

  return (
    <div className="app-shell">
      <TopBar
        view={view}
        onSelectView={handleSelectView}
        missingAssetCount={globalAssets?.missingOnDiskCount ?? 0}
        untrackedCount={portfolio?.untracked.length ?? 0}
        onOpenUntracked={() => setDrawerOpen(true)}
        sseStatus={sseStatus}
        lastEventAt={lastEventAt}
        onRefresh={() => void refreshAll()}
      />

      <main className="main-content">
        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {view === 'portfolio' && (
          <PortfolioBoard
            portfolio={portfolio}
            loading={loadingPortfolio}
            onOpenRepo={(repoId) => handleOpenRepo(repoId, 'overview')}
            onOpenUntracked={() => setDrawerOpen(true)}
          />
        )}

        {view === 'assets' && (
          <GlobalAssetQueue
            data={globalAssets}
            loading={loadingPortfolio}
            onOpenRepoAssets={(repoId) => handleOpenRepo(repoId, 'assets')}
          />
        )}

        {view === 'repo' && (
          <RepoDetailView
            detail={repoDetail}
            loading={loadingRepo}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onBack={() => handleSelectView('portfolio')}
          />
        )}
      </main>

      <UntrackedDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        repos={portfolio?.untracked ?? []}
        baseCodeDir={portfolio?.baseCodeDir ?? ''}
        onEquipRepo={equipRepo}
      />
    </div>
  );
}
