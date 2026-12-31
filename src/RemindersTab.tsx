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
} from 'lucide-react';
import type {
  ExhibitItem,
  MatterConfig,
  ReminderCategory,
  ReminderItem,
  ReminderPriority,
} from './types';
import { InlineRemove } from './InlineRemove';
import { daysUntil, dueLabel, formatAuDate, localIsoDate } from './auDate';
import { useToday } from './useToday';

interface RemindersTabProps {
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  reminders: ReminderItem[];
  loadStatus: 'loading' | 'failed' | 'ready';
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
  return localIsoDate(d);
}

function dueTone(days: number, completed: boolean): 'danger' | 'warn' | 'ok' | 'neutral' {
  if (completed) return 'ok';
  if (days < 0) return 'danger';
  return days <= 7 ? 'warn' : 'neutral';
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

interface Notice {
  ok: boolean;
  text: string;
}

function NoticeBanner({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <div
      className={`banner ${notice.ok ? 'banner-ok' : 'banner-error'}`}
      role={notice.ok ? 'status' : 'alert'}
      style={{ marginTop: 10 }}
    >
      <span>{notice.text}</span>
    </div>
  );
}

export function RemindersTab({
  matter,
  exhibits,
  reminders,
  loadStatus,
  bannerEnabled,
  onToggleBanner,
  onSaveReminder,
  onSaveRemindersBulk,
  onDeleteReminder,
}: RemindersTabProps) {
  const today = useToday();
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
    dueDate: localIsoDate(),
    dueTime: '09:00',
    category: 'Court Filing',
    priority: 'Normal',
    linkedExhibitId: '',
    notes: '',
  }));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formNotice, setFormNotice] = useState<Notice | null>(null);
  const [checklistNotice, setChecklistNotice] = useState<Notice | null>(null);
  const [rowError, setRowError] = useState<{ id: string; text: string } | null>(null);

  const matterLabel = matter.fileNumber || matter.bundleTitle || 'CourtReady Matter';

  const grouped = useMemo(() => {
    const overdue: ReminderItem[] = [];
    const dueSoon: ReminderItem[] = [];
    const upcoming: ReminderItem[] = [];
    const done: ReminderItem[] = [];

    for (const r of reminders) {
      if (r.completed) {
        done.push(r);
        continue;
      }
      const days = daysUntil(r.dueDate, today);
      if (days < 0) overdue.push(r);
      else if (days <= 7) dueSoon.push(r);
      else upcoming.push(r);
    }

    return { overdue, dueSoon, upcoming, done };
  }, [reminders, today]);

  const handleAdd = async () => {
    if (saving || !draft.title.trim() || !draft.dueDate) return;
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
    setSaving(true);
    setFormNotice(null);
    try {
      await onSaveReminder(item);
      // Clear only what was submitted, in case the next reminder was started during the save
      setDraft((d) => ({
        ...d,
        title: d.title === draft.title ? '' : d.title,
        notes: d.notes === draft.notes ? '' : d.notes,
        linkedExhibitId: d.linkedExhibitId === draft.linkedExhibitId ? '' : d.linkedExhibitId,
      }));
      setFormNotice({ ok: true, text: `Added "${item.title}", due ${formatAuDate(item.dueDate)}.` });
    } catch {
      setFormNotice({
        ok: false,
        text: 'This reminder was not saved. Your details are still in the form. Try again, or free up storage on this device.',
      });
    } finally {
      setSaving(false);
    }
  };

  const runRowAction = async (id: string, action: () => Promise<void>, failure: string) => {
    setRowError(null);
    try {
      await action();
    } catch {
      setRowError({ id, text: failure });
    }
  };

  const handleGenerateReverseChecklist = async () => {
    if (saving || !hearingDate) return;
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

    setSaving(true);
    setChecklistNotice(null);
    try {
      await onSaveRemindersBulk(items);
      setHearingDate((current) => (current === hearingDate ? '' : current));
      setChecklistNotice({
        ok: true,
        text: `Added ${items.length} reminders for the hearing on ${formatAuDate(hearingDate)}.`,
      });
    } catch {
      setChecklistNotice({
        ok: false,
        text: 'The checklist was not saved. Your hearing date is still here. Try again, or free up storage on this device.',
      });
    } finally {
      setSaving(false);
    }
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
            const days = daysUntil(r.dueDate, today);
            const ex = exhibits.find((x) => x.id === r.linkedExhibitId);
            return (
              <div key={r.id} className="check-row">
                <div className="check-row-main">
                  <label className="exclude-toggle">
                    <input
                      type="checkbox"
                      aria-label={`Mark ${r.title} complete`}
                      checked={r.completed}
                      onChange={() =>
                        void runRowAction(
                          r.id,
                          () => onSaveReminder({ ...r, completed: !r.completed }),
                          'This change was not saved. Try again.',
                        )
                      }
                    />
                  </label>
                  <div>
                    <div
                      className="check-label-title"
                      style={{ textDecoration: r.completed ? 'line-through' : 'none' }}
                    >
                      {r.title}{' '}
                      <span className={`badge badge-${dueTone(days, r.completed)} tabular-nums`}>
                        {r.completed ? 'Done' : dueLabel(days)}
                      </span>{' '}
                      <span className="badge badge-neutral">{r.category}</span>
                      {r.priority === 'High' && (
                        <span className="badge badge-danger" style={{ marginLeft: 4 }}>
                          High priority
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
                      {formatAuDate(r.dueDate)} {r.dueTime || ''}
                      {r.notes ? ` · ${r.notes}` : ''}
                    </div>
                  </div>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn"
                    title="Download a calendar file (.ics)"
                    aria-label={`Add to Calendar: ${r.title}`}
                    onClick={() =>
                      downloadIcs([r], `${r.dueDate}-${r.category.toLowerCase()}.ics`, matterLabel)
                    }
                  >
                    <Calendar size={13} /> Add to Calendar
                  </button>
                  <InlineRemove
                    label={`Delete reminder ${r.title}`}
                    confirmLabel={`Confirm delete reminder ${r.title}`}
                    title="Delete reminder"
                    open={confirmDeleteId === r.id}
                    onOpenChange={(open) => setConfirmDeleteId(open ? r.id : null)}
                    onConfirm={() =>
                      void runRowAction(
                        r.id,
                        () => onDeleteReminder(r.id),
                        'This reminder was not deleted. Try again.',
                      )
                    }
                  />
                </div>
                {rowError?.id === r.id && (
                  <div className="banner banner-error" role="alert" style={{ flexBasis: '100%' }}>
                    <span>{rowError.text}</span>
                  </div>
                )}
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
            <h2 className="panel-title">Add a Reminder</h2>
            <p className="panel-subtitle">
              Saved only on this device. Always check dates against your court orders and the Rules.
            </p>
          </div>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAdd();
          }}
        >
          <div className="tool-form-grid">
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="rem-title">Task / Deadline Title</label>
              <input
                id="rem-title"
                className="input"
                placeholder="e.g. File Response & Financial Statement…"
                value={draft.title}
                required
                pattern=".*\S.*"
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
                required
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
              <label htmlFor="rem-exhibit">Linked Exhibit (optional)</label>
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
              <label htmlFor="rem-notes">Notes (optional)</label>
              <input
                id="rem-notes"
                className="input"
                placeholder="e.g. Bring sealed copies…"
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="actions" style={{ marginTop: 10 }}>
            <button type="submit" className="btn btn-primary" aria-disabled={saving}>
              <Plus size={14} /> Add Reminder
            </button>
          </div>
          <NoticeBanner notice={formNotice} />
        </form>
      </section>

      {grouped.overdue.length > 0 && (
        <div className="banner banner-error">
          <span>
            <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {grouped.overdue.length === 1
              ? '1 deadline is overdue in this matter.'
              : `${grouped.overdue.length} deadlines are overdue in this matter.`}
          </span>
        </div>
      )}

      {renderGroup('Overdue', grouped.overdue)}
      {renderGroup('Due in the Next 7 Days', grouped.dueSoon)}
      {renderGroup('Later', grouped.upcoming)}
      {renderGroup('Completed', grouped.done)}

      {(reminders.length === 0 || loadStatus === 'failed') && (
        <section className="panel">
          {loadStatus === 'loading' && (
            <div className="empty-state" role="status">
              Loading your reminders…
            </div>
          )}
          {loadStatus === 'failed' && (
            <div className="empty-state" role="alert">
              <p>Your reminders could not be loaded. They may still be saved on this device.</p>
              <button type="button" className="btn" onClick={() => window.location.reload()}>
                Reload and Try Again
              </button>
            </div>
          )}
          {loadStatus === 'ready' && (
            <div className="empty-state">
              <CheckCircle2 size={18} style={{ marginBottom: 6, opacity: 0.6 }} />
              <div>
                No reminders for this matter yet. Add a deadline above, or create a hearing
                checklist below.
              </div>
            </div>
          )}
        </section>
      )}

      <section className="panel">
        <header className="panel-header">
          <h2 className="panel-title">Hearing Checklist &amp; Calendar</h2>
        </header>
        <form
          className="disk-export-bar"
          style={{ marginBottom: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            void handleGenerateReverseChecklist();
          }}
        >
          <div className="disk-export-info">
            <Sparkles size={15} />
            <span>
              <strong>Hearing checklist:</strong> adds 7 reminders, from 14 days before your hearing
              to the day itself. General guide only, not legal advice.
            </span>
          </div>
          <div className="actions">
            <input
              type="date"
              className="input input-date input-mono"
              aria-label="Hearing or interview date"
              value={hearingDate}
              required
              onChange={(e) => setHearingDate(e.target.value)}
            />
            <button type="submit" className="btn" aria-disabled={saving}>
              Add 7 Reminders
            </button>
          </div>
        </form>
        <NoticeBanner notice={checklistNotice} />
        <div className="actions" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn"
            disabled={activeReminders.length === 0}
            onClick={() => downloadIcs(activeReminders, 'courtready-deadlines.ics', matterLabel)}
          >
            <Download size={14} /> Export All to Calendar (.ics)
          </button>
          <label className="check-label">
            <input
              type="checkbox"
              checked={bannerEnabled}
              onChange={(e) => onToggleBanner(e.target.checked)}
            />
            <Bell size={14} /> Show due reminders when I open the app
          </label>
        </div>
      </section>
    </div>
  );
}
