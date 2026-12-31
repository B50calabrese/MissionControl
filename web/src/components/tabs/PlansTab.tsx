import { useEffect, useState } from 'react';
import type { PlanDetailItem } from '../../types';
import { MarkdownView } from '../MarkdownView';
import { StatusBadge } from '../StatusBadge';

interface PlansTabProps {
  plans: PlanDetailItem[];
}

export function PlansTab({ plans }: PlansTabProps) {
  const [selectedFilename, setSelectedFilename] = useState<string | null>(
    plans[0]?.filename ?? null,
  );

  useEffect(() => {
    if (plans.length === 0) {
      setSelectedFilename(null);
      return;
    }
    if (!plans.some((plan) => plan.filename === selectedFilename)) {
      setSelectedFilename(plans[0]?.filename ?? null);
    }
  }, [plans, selectedFilename]);

  if (plans.length === 0) {
    return (
      <div className="empty-state">
        <h3>No plans found</h3>
        <p>Add Markdown planning docs under <code>.mission-control/plans/</code>.</p>
      </div>
    );
  }

  const activePlan = plans.find((plan) => plan.filename === selectedFilename) ?? plans[0]!;

  return (
    <div className="split-layout">
      <aside className="split-sidebar" aria-label="Plans list">
        {plans.map((plan) => (
          <button
            key={plan.filename}
            type="button"
            className={`doc-list-item ${plan.filename === activePlan.filename ? 'active' : ''}`}
            onClick={() => setSelectedFilename(plan.filename)}
          >
            <div className="doc-list-title">{plan.title}</div>
            <div className="doc-list-meta">
              <StatusBadge status={plan.status} />
              <span className="mono-muted">{plan.updated || plan.filename}</span>
            </div>
          </button>
        ))}
      </aside>

      <article className="panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 16,
            paddingBottom: 12,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>{activePlan.title}</h2>
            <div className="mono-muted" style={{ marginTop: 4 }}>
              .mission-control/plans/{activePlan.filename}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StatusBadge status={activePlan.status} />
            {activePlan.updated && <span className="mono-muted">{activePlan.updated}</span>}
          </div>
        </div>

        <MarkdownView content={activePlan.body} emptyText="This plan has no body content yet." />
      </article>
    </div>
  );
}
