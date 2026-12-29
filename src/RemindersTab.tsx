import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ExhibitItem,
  MatterConfig,
  ReminderCategory,
  ReminderItem,
  ReminderPriority,
} from './types';

interface RemindersTabProps {
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  reminders: ReminderItem[];
  bannerEnabled: boolean;
  onToggleBanner: (enabled: boolean) => void;
  onSaveReminder: (item: ReminderItem) => Promise<void>;
  onSaveRemindersBulk: (items: ReminderItem[]) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
}

const CATEGORIES: ReminderCategory[] = [
  'Court Filing',
  'Hearing / Interview',
  'Service',
  'Subpoena',
  'Lawyer / Agency',
  'Personal',
];

function computeDueAt(dueDate: string, dueTime: string): number {
  const time = dueTime || '09:00';
  const parsed = new Date(`${dueDate}T${time}:00`);
  return Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
}

function addDaysIso(baseDate: string, deltaDays: number): string {
  const d = new Date(`${baseDate}T12:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function getRelativeLabel(dueDate: string, completed: boolean): {
  text: string;
  tone: 'danger' | 'warn' | 'ok' | 'neutral';
} {
  if (completed) return { text: 'Done', tone: 'ok' };
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
  const dueMs = new Date(`${dueDate}T00:00:00`).getTime();
  const diffDays = Math.round((dueMs - todayMs) / (24 * 60 * 60 * 1000));

  if (diffDays < 0) return { text: `Overdue by ${Math.abs(diffDays)}d`, tone: 'danger' };
  if (diffDays === 0) return { text: 'Due today', tone: 'warn' };
  if (diffDays <= 7) return { text: `In ${diffDays}d`, tone: 'warn' };
  return { text: `In ${diffDays}d`, tone: 'neutral' };
}

function formatIcsUtc(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function buildIcsContent(items: ReminderItem[], matterLabel: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CourtReady AU//Local Reminders//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const r of items) {
    const startUtc = formatIcsUtc(r.dueAt);
    const endUtc = formatIcsUtc(r.dueAt + 30 * 60 * 1000);
    const desc = [
      `Matter: ${matterLabel}`,
      `Category: ${r.category}`,
      `Priority: ${r.priority}`,
      r.notes ? `Notes: ${r.notes}` : '',
    ]
      .filter(Boolean)
      .join('\\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${r.id}@courtready-au.local`,
      `DTSTAMP:${formatIcsUtc(Date.now())}`,
      `DTSTART:${startUtc}`,
      `DTEND:${endUtc}`,
      `SUMMARY:${r.title.replace(/[\r\n]/g, ' ')}`,
      `DESCRIPTION:${desc.replace(/[\r\n]/g, ' ')}`,
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:1 day until ${r.title}`,
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-PT1H',
      'ACTION:DISPLAY',
      `DESCRIPTION:1 hour until ${r.title}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function downloadIcs(items: ReminderItem[], fileName: string, matterLabel: string): void {
  const blob = new Blob([buildIcsContent(items, matterLabel)], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function RemindersTab({
  matter,
  exhibits,
  reminders,
  bannerEnabled,
  onToggleBanner,
  onSaveReminder,
  onSaveRemindersBulk,
  onDeleteReminder,
}: RemindersTabProps) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [hearingDate, setHearingDate] = useState('');
  const [draft, setDraft] = useState<{
    title: string;
    dueDate: string;
    dueTime: string;
    category: ReminderCategory;
    priority: ReminderPriority;
    linkedExhibitId: string;
    notes: string;
  }>(() => ({
    title: '',
    dueDate: new Date().toISOString().slice(0, 10),
    dueTime: '09:00',
    category: 'Court Filing',
    priority: 'Normal',
    linkedExhibitId: '',
    notes: '',
  }));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const matterLabel = matter.fileNumber || matter.bundleTitle || 'CourtReady Matter';

  const grouped = useMemo(() => {
    const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
    const sevenDaysMs = todayMs + 7 * 24 * 60 * 60 * 1000;

    const overdue: ReminderItem[] = [];
    const dueSoon: ReminderItem[] = [];
    const upcoming: ReminderItem[] = [];
    const done: ReminderItem[] = [];

    for (const r of reminders) {
      if (r.completed) {
        done.push(r);
        continue;
      }
      const dueDayMs = new Date(`${r.dueDate}T00:00:00`).getTime();
      if (dueDayMs < todayMs) overdue.push(r);
      else if (dueDayMs <= sevenDaysMs) dueSoon.push(r);
      else upcoming.push(r);
    }

    return { overdue, dueSoon, upcoming, done };
  }, [reminders, todayStr]);

  const handleAdd = async () => {
    if (!draft.title.trim() || !draft.dueDate) return;
    const item: ReminderItem = {
      id: crypto.randomUUID(),
      matterId: matter.id,
      title: draft.title.trim(),
      dueDate: draft.dueDate,
      dueTime: draft.dueTime,
      dueAt: computeDueAt(draft.dueDate, draft.dueTime),
      category: draft.category,
      priority: draft.priority,
      linkedExhibitId: draft.linkedExhibitId,
      notes: draft.notes.trim(),
      completed: false,
      createdAt: Date.now(),
    };
    await onSaveReminder(item);
    setDraft((d) => ({ ...d, title: '', notes: '', linkedExhibitId: '' }));
  };

  const handleGenerateReverseChecklist = async () => {
    if (!hearingDate) return;
    const template: Array<{
      offset: number;
      title: string;
      category: ReminderCategory;
      priority: ReminderPriority;
      notes: string;
    }> = [
      {
        offset: -14,
        title: 'Finalise draft affidavit & cross-check annexures',
        category: 'Court Filing',
        priority: 'High',
        notes: 'General guide: verify Rule 5.08 page/annexure caps before witnessing.',
      },
      {
        offset: -10,
        title: 'Witness & deponent sign Annexure Certificates (JP / Lawyer)',
        category: 'Court Filing',
        priority: 'High',
        notes: 'Bring photo ID and full printed/bound copy if signing in person.',
      },
      {
        offset: -7,
        title: 'Upload bundle to ComCourts Portal (<= 30 MB parts)',
        category: 'Court Filing',
        priority: 'High',
        notes: 'Upload 00_Index.pdf and Parts in order; record receipt numbers.',
      },
      {
        offset: -5,
        title: 'Serve sealed copies on other party & ICL (if appointed)',
        category: 'Service',
        priority: 'High',
        notes: 'ComCourts upload alone does not serve the other party.',
      },
      {
        offset: -3,
        title: 'File Affidavit of Service on ComCourts',
        category: 'Service',
        priority: 'Normal',
        notes: 'Attach proof of email/post/personal service.',
      },
      {
        offset: -1,
        title: 'Pack printed hearing bundle, Case Outline & Minute of Orders',
        category: 'Hearing / Interview',
        priority: 'Normal',
        notes: 'Confirm courtroom / MS Teams link and pin Key Exhibits in Prep Mode.',
      },
      {
        offset: 0,
        title: 'Hearing / Interview Day',
        category: 'Hearing / Interview',
        priority: 'High',
        notes: 'Arrive 30 minutes early.',
      },
    ];

    const items: ReminderItem[] = template.map((t) => {
      const dueDate = addDaysIso(hearingDate, t.offset);
      return {
        id: crypto.randomUUID(),
        matterId: matter.id,
        title: t.title,
        dueDate,
        dueTime: '09:00',
        dueAt: computeDueAt(dueDate, '09:00'),
        category: t.category,
        priority: t.priority,
        linkedExhibitId: '',
        notes: t.notes,
        completed: false,
        createdAt: Date.now(),
      };
    });

    await onSaveRemindersBulk(items);
  };

  const renderGroup = (title: string, items: ReminderItem[]) => {
    if (items.length === 0) return null;
    return (
      <section className="panel" key={title}>
        <header className="panel-header">
          <h3 className="panel-title">
            {title} ({items.length})
          </h3>
        </header>
        <div className="check-list">
          {items.map((r) => {
            const rel = getRelativeLabel(r.dueDate, r.completed);
            const ex = exhibits.find((x) => x.id === r.linkedExhibitId);
            return (
              <div key={r.id} className="check-row" style={{ opacity: r.completed ? 0.65 : 1 }}>
                <div className="check-row-main">
                  <input
                    type="checkbox"
                    aria-label={`Mark ${r.title} complete`}
                    checked={r.completed}
                    onChange={() => void onSaveReminder({ ...r, completed: !r.completed })}
                  />
                  <div>
                    <div
                      className="check-label-title"
                      style={{ textDecoration: r.completed ? 'line-through' : 'none' }}
                    >
                      {r.title}{' '}
                      <span className={`badge badge-${rel.tone} tabular-nums`}>{rel.text}</span>{' '}
                      <span className="badge badge-neutral">{r.category}</span>
                      {r.priority === 'High' && (
                        <span className="badge badge-danger" style={{ marginLeft: 4 }}>
                          High
                        </span>
                      )}
                      {ex && (
                        <span className="badge badge-accent" style={{ marginLeft: 4 }}>
                          {ex.code}
                        </span>
                      )}
                    </div>
                    <div className="check-detail tabular-nums">
                      <Clock size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                      {r.dueDate} {r.dueTime || ''}
                      {r.notes ? ` · ${r.notes}` : ''}
                    </div>
                  </div>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn"
                    title="Export single reminder to .ics"
                    onClick={() =>
                      downloadIcs([r], `${r.dueDate}-${r.category.toLowerCase()}.ics`, matterLabel)
                    }
                  >
                    <Calendar size={13} /> .ics
                  </button>
                  {confirmDeleteId === r.id ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-danger"
                        aria-label={`Confirm delete reminder ${r.title}`}
                        onClick={() => {
                          void onDeleteReminder(r.id);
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
                      aria-label={`Delete reminder ${r.title}`}
                      title="Delete reminder"
                      onClick={() => setConfirmDeleteId(r.id)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const activeReminders = reminders.filter((r) => !r.completed);

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Reminders &amp; Deadlines</h2>
            <p className="panel-subtitle">
              Local-only deadline tracker per matter with .ics calendar export. General guide only
              — always verify filing/service dates under Court orders and Rules.
            </p>
          </div>
          <div className="actions">
            <label className="check-label">
              <input
                type="checkbox"
                checked={bannerEnabled}
                onChange={(e) => onToggleBanner(e.target.checked)}
              />
              <Bell size={14} /> Show Due-Today Banner on Open
            </label>
            <button
              type="button"
              className="btn btn-primary"
              disabled={activeReminders.length === 0}
              onClick={() =>
                downloadIcs(activeReminders, 'courtready-deadlines.ics', matterLabel)
              }
            >
              <Download size={14} /> Export All Active (.ics)
            </button>
          </div>
        </header>

        <div className="disk-export-bar" style={{ marginBottom: 12 }}>
          <div className="disk-export-info">
            <Sparkles size={15} />
            <span>
              <strong>Reverse Hearing Template</strong> (general guide only — not legal advice):
            </span>
          </div>
          <div className="actions">
            <input
              type="date"
              className="input input-date input-mono"
              aria-label="Hearing or interview date"
              value={hearingDate}
              onChange={(e) => setHearingDate(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              disabled={!hearingDate}
              onClick={() => void handleGenerateReverseChecklist()}
            >
              Generate 7-Step Checklist
            </button>
          </div>
        </div>

        <div className="tool-form-grid">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="rem-title">Task / Deadline Title</label>
            <input
              id="rem-title"
              className="input"
              placeholder="e.g. File Response & Financial Statement…"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="rem-date">Due Date</label>
            <input
              id="rem-date"
              type="date"
              className="input input-mono"
              value={draft.dueDate}
              onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="rem-time">Time</label>
            <input
              id="rem-time"
              type="time"
              className="input input-mono"
              value={draft.dueTime}
              onChange={(e) => setDraft({ ...draft, dueTime: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="rem-cat">Category</label>
            <select
              id="rem-cat"
              className="select"
              value={draft.category}
              onChange={(e) =>
                setDraft({ ...draft, category: e.target.value as ReminderCategory })
              }
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rem-prio">Priority</label>
            <select
              id="rem-prio"
              className="select"
              value={draft.priority}
              onChange={(e) =>
                setDraft({ ...draft, priority: e.target.value as ReminderPriority })
              }
            >
              <option value="Normal">Normal</option>
              <option value="High">High</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="rem-exhibit">Linked Exhibit (Optional)</label>
            <select
              id="rem-exhibit"
              className="select"
              value={draft.linkedExhibitId}
              onChange={(e) => setDraft({ ...draft, linkedExhibitId: e.target.value })}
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
            <label htmlFor="rem-notes">Notes</label>
            <input
              id="rem-notes"
              className="input"
              placeholder="Optional details…"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            />
          </div>
        </div>
        <div className="actions" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!draft.title.trim() || !draft.dueDate}
            onClick={() => void handleAdd()}
          >
            <Plus size={14} /> Add Reminder
          </button>
        </div>
      </section>

      {grouped.overdue.length > 0 && (
        <div className="banner banner-error">
          <span>
            <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {grouped.overdue.length} overdue deadline(s) in this matter.
          </span>
        </div>
      )}

      {renderGroup('Overdue', grouped.overdue)}
      {renderGroup('Due Soon (<= 7 Days)', grouped.dueSoon)}
      {renderGroup('Upcoming', grouped.upcoming)}
      {renderGroup('Completed', grouped.done)}

      {reminders.length === 0 && (
        <section className="panel">
          <div className="empty-state">
            <CheckCircle2 size={18} style={{ marginBottom: 6, opacity: 0.6 }} />
            <div>No reminders for this matter yet. Add a deadline or use a Reverse Hearing Template.</div>
          </div>
        </section>
      )}
    </div>
  );
}
