import { useEffect, useState } from 'react';
import type { BriefDetailItem } from '../../types';
import { MarkdownView } from '../MarkdownView';
import { StatusBadge } from '../StatusBadge';

interface BriefsTabProps {
  briefs: BriefDetailItem[];
}

export function BriefsTab({ briefs }: BriefsTabProps) {
  const [selectedFilename, setSelectedFilename] = useState<string | null>(
    briefs[0]?.filename ?? null,
  );

  useEffect(() => {
    if (briefs.length === 0) {
      setSelectedFilename(null);
      return;
    }
    if (!briefs.some((brief) => brief.filename === selectedFilename)) {
      setSelectedFilename(briefs[0]?.filename ?? null);
    }
  }, [briefs, selectedFilename]);

  if (briefs.length === 0) {
    return (
      <div className="empty-state">
        <h3>No briefs found</h3>
        <p>Slice a plan into work orders under <code>.mission-control/briefs/</code>.</p>
      </div>
    );
  }

  const activeBrief = briefs.find((brief) => brief.filename === selectedFilename) ?? briefs[0]!;

  return (
    <div className="split-layout">
      <aside className="split-sidebar" aria-label="Briefs list">
        {briefs.map((brief) => (
          <button
            key={brief.filename}
            type="button"
            className={`doc-list-item ${brief.filename === activeBrief.filename ? 'active' : ''}`}
            onClick={() => setSelectedFilename(brief.filename)}
          >
            <div className="doc-list-title">{brief.title}</div>
            <div className="doc-list-meta">
              <StatusBadge status={brief.status} />
              <span className="mono-muted">{brief.created || brief.filename}</span>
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
            <h2 style={{ margin: 0, fontSize: 18 }}>{activeBrief.title}</h2>
            <div className="mono-muted" style={{ marginTop: 4 }}>
              .mission-control/briefs/{activeBrief.filename}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StatusBadge status={activeBrief.status} />
            {activeBrief.created && <span className="mono-muted">{activeBrief.created}</span>}
          </div>
        </div>

        <MarkdownView
          content={activeBrief.rawBody}
          emptyText="This brief has no body content yet."
        />
      </article>
    </div>
  );
}
