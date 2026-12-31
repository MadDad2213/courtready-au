import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Search, X } from 'lucide-react';
import { LAW_REFERENCE_ENTRIES, type LawReferenceEntry } from './lawReference';

interface LawGuideDrawerProps {
  open: boolean;
  onClose: () => void;
}

type CategoryFilter = 'all' | LawReferenceEntry['category'];

export function LawGuideDrawer({ open, onClose }: LawGuideDrawerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LAW_REFERENCE_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.citation.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.checklist.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  if (!open) return null;

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Australian Family Law Quick Reference">
      <div className="drawer-panel">
        <div className="modal-header">
          <strong>Australian Family Law &amp; eFiling Reference</strong>
          <button type="button" className="btn btn-icon" aria-label="Close" onClick={onClose} title="Close (Esc)">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-body">
          <div className="banner banner-warn" style={{ marginBottom: 12 }}>
            <span>
              <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Reference summary only — not legal advice. Always check current legislation/rules and
              confirm with your lawyer before filing.
            </span>
          </div>

          <div className="filter-toolbar" style={{ marginBottom: 12 }}>
            <div className="search-box" style={{ maxWidth: '100%' }}>
              <Search size={14} />
              <input
                className="input search-input"
                aria-label="Search rules, sections, or limits"
                placeholder="Search rules, sections, limits (e.g. 5.08, 114Q, 30 MB)…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="chip-group">
              {(
                [
                  ['all', 'All'],
                  ['FCFCOA Rules 2021', 'FCFCOA Rules'],
                  ['Family Law Act 1975', 'Family Law Act'],
                  ['eFiling Technical Rules', 'eFiling'],
                ] as Array<[CategoryFilter, string]>
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip ${category === cat ? 'active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">No matching rules or sections.</div>
          ) : (
            <div className="check-list">
              {filtered.map((entry) => (
                <div key={entry.id} className="panel" style={{ marginBottom: 10 }}>
                  <div className="panel-header" style={{ marginBottom: 6 }}>
                    <strong style={{ fontSize: '0.84375rem' }}>
                      {entry.citation} — {entry.title}
                    </strong>
                    <span className="badge badge-ok">{entry.category}</span>
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    {entry.summary}
                  </p>
                  <ul className="law-checklist">
                    {entry.checklist.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
