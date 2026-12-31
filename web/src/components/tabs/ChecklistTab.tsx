import { useMemo, useState } from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type { ChecklistDetailSection, ChecklistItem } from '../../types';

interface ChecklistTabProps {
  title: string;
  filename: string;
  data: ChecklistDetailSection;
}

type FilterMode = 'all' | 'open' | 'done';

export function ChecklistTab({ title, filename, data }: ChecklistTabProps) {
  const [filter, setFilter] = useState<FilterMode>('all');

  const openCount = useMemo(() => data.items.filter((i) => !i.checked).length, [data.items]);
  const doneCount = data.items.length - openCount;

  const grouped = useMemo(() => {
    const filtered = data.items.filter((item) => {
      if (filter === 'open') return !item.checked;
      if (filter === 'done') return item.checked;
      return true;
    });

    const map = new Map<string, ChecklistItem[]>();
    for (const item of filtered) {
      const section = item.section || 'Items';
      const list = map.get(section) ?? [];
      list.push(item);
      map.set(section, list);
    }
    return Array.from(map.entries());
  }, [data.items, filter]);

  if (!data.exists) {
    return (
      <div className="empty-state">
        <h3>Missing {filename}</h3>
        <p>Add <code>.mission-control/{filename}</code> to track {title.toLowerCase()}.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="filter-bar">
        <div className="segmented" role="tablist" aria-label={`Filter ${title}`}>
          <button
            type="button"
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All ({data.items.length})
          </button>
          <button
            type="button"
            className={filter === 'open' ? 'active' : ''}
            onClick={() => setFilter('open')}
          >
            Open ({openCount})
          </button>
          <button
            type="button"
            className={filter === 'done' ? 'active' : ''}
            onClick={() => setFilter('done')}
          >
            Done ({doneCount})
          </button>
        </div>
        <span className="mono-muted">.mission-control/{filename}</span>
      </div>

      {grouped.length === 0 ? (
        <div className="empty-state">
          <p>No {filter === 'all' ? '' : `${filter} `}items found in {filename}.</p>
        </div>
      ) : (
        grouped.map(([sectionName, items]) => (
          <div key={sectionName} className="checklist-section">
            <h3 className="checklist-section-title">{sectionName}</h3>
            <div className="checklist-items">
              {items.map((item, idx) => (
                <div
                  key={`${sectionName}:${item.line ?? idx}:${item.text}`}
                  className={`checklist-row ${item.checked ? 'checked' : ''}`}
                >
                  <span className={`checklist-checkbox ${item.checked ? 'checked' : ''}`}>
                    {item.checked ? <CheckSquare size={16} /> : <Square size={16} />}
                  </span>
                  <div className="checklist-body">
                    <div className="checklist-text">
                      {item.tags.length > 0 && (
                        <span className="tag-row">
                          {item.tags.map((tag) => (
                            <span key={tag} className="tag-pill">
                              {tag}
                            </span>
                          ))}
                        </span>
                      )}
                      <span>{item.text}</span>
                    </div>
                    {item.notes.length > 0 && (
                      <ul className="checklist-notes">
                        {item.notes.map((note, noteIdx) => (
                          <li key={noteIdx}>{note}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
