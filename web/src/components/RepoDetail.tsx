import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import type { DetailTab, RepoDetail } from '../types';
import { StatusBadge } from './StatusBadge';
import { AssetsTab } from './tabs/AssetsTab';
import { BriefsTab } from './tabs/BriefsTab';
import { ChecklistTab } from './tabs/ChecklistTab';
import { OverviewTab } from './tabs/OverviewTab';
import { PlansTab } from './tabs/PlansTab';
import { PulseTab } from './tabs/PulseTab';

interface RepoDetailViewProps {
  detail: RepoDetail | null;
  loading: boolean;
  activeTab: DetailTab;
  onSelectTab: (tab: DetailTab) => void;
  onBack: () => void;
}

const TAB_DEFS: { id: DetailTab; label: string }[] = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'pulse', label: 'PULSE' },
  { id: 'plans', label: 'PLANS' },
  { id: 'bugs', label: 'BUGS' },
  { id: 'improvements', label: 'IMPROVEMENTS' },
  { id: 'explore', label: 'EXPLORE' },
  { id: 'assets', label: 'ASSETS' },
  { id: 'briefs', label: 'BRIEFS' },
];

export function RepoDetailView({
  detail,
  loading,
  activeTab,
  onSelectTab,
  onBack,
}: RepoDetailViewProps) {
  const [diagOpen, setDiagOpen] = useState(false);

  if (loading && !detail) {
    return (
      <section>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>Back to Portfolio</span>
        </button>
        <div className="empty-state" style={{ marginTop: 16 }}>
          Loading repository brief...
        </div>
      </section>
    );
  }

  if (!detail) {
    return (
      <section>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>Back to Portfolio</span>
        </button>
        <div className="empty-state" style={{ marginTop: 16 }}>
          Repository data unavailable.
        </div>
      </section>
    );
  }

  const { summary, validation } = detail;
  const issueFiles = validation.files.filter((f) => f.diagnostics.length > 0);
  const totalIssues = validation.errorCount + validation.warningCount;

  const getTabCount = (tab: DetailTab): number | null => {
    switch (tab) {
      case 'plans':
        return summary.counts.totalPlans;
      case 'bugs':
        return summary.counts.openBugs;
      case 'improvements':
        return summary.counts.openImprovements;
      case 'explore':
        return summary.counts.exploreIdeas;
      case 'assets':
        return summary.counts.missingAssets;
      case 'briefs':
        return summary.counts.totalBriefs;
      default:
        return null;
    }
  };

  return (
    <section>
      <div className="detail-header">
        <div>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={15} />
            <span>Back to Portfolio</span>
          </button>
        </div>

        <div className="detail-title-bar">
          <div>
            <div className="detail-title-row">
              <h1 className="page-title">{summary.name}</h1>
              <StatusBadge status={summary.status} />
            </div>
            {summary.milestone && (
              <p className="page-subtitle">{summary.milestone}</p>
            )}
          </div>
          <span className="mono-muted">{summary.path}</span>
        </div>

        {totalIssues > 0 && (
          <div className={`validation-panel ${validation.errorCount > 0 ? 'has-errors' : ''}`}>
            <button
              type="button"
              className="validation-panel-toggle"
              onClick={() => setDiagOpen((prev) => !prev)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={15} />
                <span>
                  Schema validation: {validation.errorCount} error
                  {validation.errorCount === 1 ? '' : 's'}, {validation.warningCount} warning
                  {validation.warningCount === 1 ? '' : 's'}
                </span>
              </span>
              {diagOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
            {diagOpen && (
              <div className="validation-panel-body">
                {issueFiles.map((file) => (
                  <div key={file.file} className="validation-file">
                    <code style={{ fontWeight: 600 }}>{file.file}</code>
                    {file.diagnostics.map((d, idx) => (
                      <div key={idx} className="validation-diag">
                        <span
                          className={`badge ${d.severity === 'error' ? 'badge-rose' : 'badge-amber'}`}
                          style={{ marginRight: 6 }}
                        >
                          {d.severity}
                        </span>
                        <code>{d.code}</code> — {d.message}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="tabs-bar" role="tablist" aria-label="Repository sections">
        {TAB_DEFS.map((tab) => {
          const count = getTabCount(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              <span>{tab.label}</span>
              {count !== null && count > 0 && (
                <span className={`count-pill ${tab.id === 'assets' ? 'danger' : tab.id === 'bugs' ? 'warn' : ''}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && <OverviewTab overview={detail.overview} />}
      {activeTab === 'pulse' && <PulseTab pulse={detail.pulse} />}
      {activeTab === 'plans' && <PlansTab plans={detail.plans} />}
      {activeTab === 'bugs' && (
        <ChecklistTab title="Bugs" filename="BUGS.md" data={detail.bugs} />
      )}
      {activeTab === 'improvements' && (
        <ChecklistTab
          title="Improvements"
          filename="IMPROVEMENTS.md"
          data={detail.improvements}
        />
      )}
      {activeTab === 'explore' && (
        <ChecklistTab title="Explore" filename="EXPLORE.md" data={detail.explore} />
      )}
      {activeTab === 'assets' && <AssetsTab assets={detail.assets} />}
      {activeTab === 'briefs' && <BriefsTab briefs={detail.briefs} />}
    </section>
  );
}
