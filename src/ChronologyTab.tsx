import { useMemo, useState } from 'react';
import { Calendar, Edit3, FileDown, Plus, Sparkles, Trash2 } from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { ExhibitItem } from './types';

type Track =
  | 'Parenting'
  | 'School'
  | 'Police/SAPOL'
  | 'Medical/Testing'
  | 'Costs/Billing'
  | 'Court Orders';

interface TimelineEvent {
  id: string;
  date: string;
  track: Track;
  event: string;
  exhibitId: string;
  source: string;
}

const TRACKS: Track[] = [
  'Parenting',
  'School',
  'Police/SAPOL',
  'Medical/Testing',
  'Costs/Billing',
  'Court Orders',
];

const STORAGE_KEY = 'courtready-chronology';

function loadEvents(): TimelineEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TimelineEvent[]) : [];
  } catch {
    return [];
  }
}

function formatAUDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function ChronologyTab({
  exhibits,
  onJumpToExhibit,
}: {
  exhibits: ExhibitItem[];
  onJumpToExhibit?: (exhibit: ExhibitItem) => void;
}) {
  const [events, setEvents] = useState<TimelineEvent[]>(loadEvents);
  const [track, setTrack] = useState<'All' | Track>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [draft, setDraft] = useState<{
    date: string;
    track: Track;
    event: string;
    exhibitId: string;
    source: string;
  }>({
    date: '',
    track: 'Parenting',
    event: '',
    exhibitId: '',
    source: '',
  });

  const visible = useMemo(
    () =>
      events
        .filter((e) => track === 'All' || e.track === track)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, track],
  );

  const save = (next: TimelineEvent[]) => {
    setEvents(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const handleSubmit = () => {
    if (!draft.date || !draft.event.trim()) return;
    if (editingId) {
      save(events.map((e) => (e.id === editingId ? { ...draft, id: editingId } : e)));
      setEditingId(null);
    } else {
      save([...events, { ...draft, id: crypto.randomUUID() }]);
    }
    setDraft({ date: draft.date, track: draft.track, event: '', exhibitId: '', source: '' });
  };

  const startEdit = (ev: TimelineEvent) => {
    setEditingId(ev.id);
    setDraft({
      date: ev.date,
      track: ev.track,
      event: ev.event,
      exhibitId: ev.exhibitId,
      source: ev.source,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft({ date: '', track: 'Parenting', event: '', exhibitId: '', source: '' });
  };

  const importExhibits = () => {
    const exhibitsWithDates = exhibits.filter((x) => !x.excluded && x.date);
    if (exhibitsWithDates.length === 0) {
      setImportMsg({ text: 'No exhibit dates to import — add dates to your exhibits in the Bundle tab first.', ok: false });
      window.setTimeout(() => setImportMsg(null), 5000);
      return;
    }
    const existingIds = new Set(events.map((e) => e.exhibitId).filter(Boolean));
    const imported: TimelineEvent[] = exhibitsWithDates
      .filter((x) => !existingIds.has(x.id))
      .map((x) => ({
        id: crypto.randomUUID(),
        date: x.date,
        track: 'Court Orders' as Track,
        event: x.description || x.fileName,
        exhibitId: x.id,
        source: x.fileName,
      }));
    if (imported.length === 0) {
      setImportMsg({ text: 'All dated exhibits are already in the timeline.', ok: false });
    } else {
      save([...events, ...imported]);
      setImportMsg({ text: `Imported ${imported.length} exhibit${imported.length === 1 ? '' : 's'} as Court Orders events. You can edit the category on each one.`, ok: true });
    }
    window.setTimeout(() => setImportMsg(null), 5000);
  };

  const exportPdf = async () => {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    const pageW = 841.89; // A4 landscape
    const pageH = 595.28;
    const xs = [36, 114, 214, 520, 626];
    const rowHeight = 20;
    const rowsPerPage = 22;

    const totalPages = Math.max(1, Math.ceil(visible.length / rowsPerPage));

    for (let p = 0; p < totalPages; p++) {
      const page = pdf.addPage([pageW, pageH]);
      page.drawText('Court Chronology / Timeline', { x: 36, y: 556, size: 15, font: bold });
      page.drawText(
        `Filter: ${track} · ${visible.length} event(s) · Reference tool only — not legal advice`,
        { x: 36, y: 539, size: 9, font, color: rgb(0.35, 0.4, 0.45) },
      );

      const headers = ['Date', 'Track', 'Event', 'Linked Exhibit', 'Source'];
      headers.forEach((h, i) =>
        page.drawText(h, { x: xs[i], y: 514, size: 9, font: bold }),
      );
      page.drawLine({
        start: { x: 36, y: 508 },
        end: { x: pageW - 36, y: 508 },
        thickness: 0.75,
        color: rgb(0.75, 0.78, 0.82),
      });

      const slice = visible.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
      slice.forEach((e, idx) => {
        const y = 490 - idx * rowHeight;
        const ex = exhibits.find((x) => x.id === e.exhibitId);
        const vals = [
          e.date,
          e.track,
          e.event.slice(0, 58),
          ex ? ex.code : '—',
          e.source.slice(0, 34),
        ];
        vals.forEach((v, i) => page.drawText(v, { x: xs[i], y, size: 8.5, font }));
      });

      page.drawText(`Page ${p + 1} of ${totalPages}`, {
        x: pageW - 100,
        y: 24,
        size: 8.5,
        font,
        color: rgb(0.4, 0.45, 0.5),
      });
    }

    const bytes = await pdf.save();
    const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'court-timeline.pdf';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Visual Chronology Builder</h2>
            <p className="panel-subtitle">
              Chronological event tracker linked to exhibits. Reference tool only — not legal
              advice.
            </p>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={importExhibits}>
              <Sparkles size={14} /> Auto-Import Exhibit Dates
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void exportPdf()}
              disabled={visible.length === 0}
            >
              <FileDown size={14} /> Export Court Timeline PDF
            </button>
          </div>
        </header>

        {importMsg && (
          <div
            className={`banner ${importMsg.ok ? 'banner-ok' : 'banner-warn'}`}
            style={{ marginBottom: 8 }}
          >
            {importMsg.text}
          </div>
        )}

        <div className="chip-group" style={{ marginBottom: 12 }}>
          {(['All', ...TRACKS] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`chip ${track === t ? 'active' : ''}`}
              onClick={() => setTrack(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="tool-form-grid">
          <div className="field">
            <label htmlFor="chrono-date">Date</label>
            <input
              id="chrono-date"
              type="date"
              className="input input-mono"
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
            {!draft.date && draft.event.trim() && (
              <span style={{ fontSize: '0.71875rem', color: 'var(--danger)', marginTop: 3 }}>
                Date is required
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="chrono-track">Category</label>
            <select
              id="chrono-track"
              className="select"
              value={draft.track}
              onChange={(e) => setDraft({ ...draft, track: e.target.value as Track })}
            >
              {TRACKS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="chrono-event">Event Summary</label>
            <input
              id="chrono-event"
              className="input"
              placeholder="Factual description of event…"
              value={draft.event}
              onChange={(e) => setDraft({ ...draft, event: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="chrono-exhibit">Linked Exhibit</label>
            <select
              id="chrono-exhibit"
              className="select"
              value={draft.exhibitId}
              onChange={(e) => setDraft({ ...draft, exhibitId: e.target.value })}
            >
              <option value="">None</option>
              {exhibits.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.code} — {x.fileName}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="chrono-source">Source</label>
            <input
              id="chrono-source"
              className="input"
              placeholder="e.g. SAPOL report, SMS…"
              value={draft.source}
              onChange={(e) => setDraft({ ...draft, source: e.target.value })}
            />
          </div>
        </div>

        <div className="actions" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!draft.date || !draft.event.trim()}
            title={!draft.date ? 'Pick a date first' : !draft.event.trim() ? 'Enter an event description' : ''}
          >
            <Plus size={14} /> {editingId ? 'Save Changes' : 'Add Event'}
          </button>
          {(!draft.date || !draft.event.trim()) && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
              {!draft.date && !draft.event.trim()
                ? 'Fill in a date and event description to add'
                : !draft.date
                  ? 'Pick a date to continue'
                  : 'Enter an event description to continue'}
            </span>
          )}
          {editingId && (
            <button type="button" className="btn" onClick={cancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '7rem' }}>Date</th>
                <th style={{ width: '8.125rem' }}>Category</th>
                <th>Event</th>
                <th style={{ width: '7.5rem' }}>Exhibit</th>
                <th style={{ width: '11.25rem' }}>Source</th>
                <th style={{ width: '5.5rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((e) => {
                const ex = exhibits.find((x) => x.id === e.exhibitId);
                return (
                  <tr key={e.id}>
                    <td className="input-mono tabular-nums">{formatAUDate(e.date)}</td>
                    <td>
                      <span className="badge badge-neutral">{e.track}</span>
                    </td>
                    <td>{e.event}</td>
                    <td>
                      {ex ? (
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: '2px 7px', fontSize: '0.75rem' }}
                          onClick={() => onJumpToExhibit?.(ex)}
                        >
                          {ex.code}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.78125rem' }}>
                      {e.source || '—'}
                    </td>
                    <td>
                      <div className="actions" style={{ gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-icon"
                          aria-label="Edit event"
                          title="Edit event"
                          onClick={() => startEdit(e)}
                        >
                          <Edit3 size={13} aria-hidden="true" />
                        </button>
                        {confirmDeleteId === e.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger"
                              aria-label="Confirm remove event"
                              onClick={() => {
                                save(events.filter((x) => x.id !== e.id));
                                setConfirmDeleteId(null);
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-icon btn-danger"
                            aria-label="Remove event"
                            title="Remove event"
                            onClick={() => setConfirmDeleteId(e.id)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 && (
            <div className="empty-state">
              <Calendar size={18} style={{ marginBottom: 6, opacity: 0.6 }} />
              <div>Add dated events above or auto-import dates from your exhibits.</div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
