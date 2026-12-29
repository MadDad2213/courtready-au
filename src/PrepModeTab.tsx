import { useMemo, useState } from 'react';
import { HelpTip } from './HelpTip';
import {
  CheckSquare,
  Eye,
  Pin,
  PinOff,
  Square,
} from 'lucide-react';
import type { ExhibitItem } from './types';

interface PrepModeTabProps {
  exhibits: ExhibitItem[];
  onPreviewExhibit: (exhibit: ExhibitItem) => Promise<void>;
}

interface PinnedNote {
  exhibitId: string;
  note: string;
}

const PINS_KEY = 'courtready-prep-pins';
const CHECKLIST_KEY = 'courtready-prep-checklist';

const PRE_HEARING_ITEMS = [
  's 60I FDR Certificate (or statutory exemption ground in affidavit)',
  'Notice of Child Abuse, Family Violence or Risk (s 67Z)',
  'Genuine Steps Certificate & Parenting Questionnaire (where required)',
  '1-page Minute of Proposed Orders (exact wording of orders sought)',
  'Affidavit within Rule 5.08 limits (Div 2: 10 pp / 5 annexures; Div 1: 25 pp / 10 annexures)',
  'Witness-signed Annexure Certificates (Rule 8.15) & confidential address check (Rule 8.15(2))',
  'Sealed ComCourts copies served on other party & ICL + Affidavit of Service filed',
  'Harman undertaking & s 114Q / Rule 8.11 privacy check completed',
];

export const GLOSSARY_TERMS = [
  {
    term: 'Interlocutory / Interim',
    tip: 'A temporary court order made before the final hearing. It is not the final decision.',
  },
  {
    term: 'Jurat',
    tip: 'A formal written statement confirming the facts in an affidavit are true.',
  },
  {
    term: 'Ex parte',
    tip: 'A court application made without notifying the other party. Used in urgent situations.',
  },
  {
    term: 'Conduct money',
    tip: 'A payment made to the court to cover the cost of serving documents on the other party.',
  },
  {
    term: 'ICL',
    tip: "Independent Child Lawyer - a lawyer appointed to represent the child's best interests.",
  },
  {
    term: 'Harman undertaking',
    tip: 'A promise to the court to stop a pattern of abusive or vexatious filings. Breach can result in sanctions.',
  },
];

export const AU_HELPLINES = [
  { href: 'tel:1800050321', phone: '1800 050 321', label: 'Legal Aid (national)', phoneClass: 'support-phone' },
  { href: 'tel:1800737732', phone: '1800 737 732', label: '1800RESPECT', phoneClass: 'support-phone' },
  { href: 'tel:131114', phone: '13 11 14', label: 'Lifeline', phoneClass: 'support-phone' },
  { href: '/support', phone: 'Legal Aid Commissions', label: 'State-based', phoneClass: 'support-link' },
];

function loadPins(): PinnedNote[] {
  try {
    return JSON.parse(localStorage.getItem(PINS_KEY) || '[]') as PinnedNote[];
  } catch {
    return [];
  }
}

function loadChecked(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function PrepModeTab({ exhibits, onPreviewExhibit }: PrepModeTabProps) {
  const [pins, setPins] = useState<PinnedNote[]>(loadPins);
  const [checked, setChecked] = useState<Record<string, boolean>>(loadChecked);
  const [selectedExhibitId, setSelectedExhibitId] = useState('');

  const activeExhibits = useMemo(() => exhibits.filter((e) => !e.excluded), [exhibits]);

  const savePins = (next: PinnedNote[]) => {
    setPins(next);
    localStorage.setItem(PINS_KEY, JSON.stringify(next));
  };

  const toggleCheck = (item: string) => {
    const next = { ...checked, [item]: !checked[item] };
    setChecked(next);
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
  };

  const pinExhibit = () => {
    if (!selectedExhibitId || pins.length >= 20) return;
    if (pins.some((p) => p.exhibitId === selectedExhibitId)) return;
    savePins([...pins, { exhibitId: selectedExhibitId, note: '' }]);
    setSelectedExhibitId('');
  };

  const updateNote = (exhibitId: string, note: string) => {
    savePins(pins.map((p) => (p.exhibitId === exhibitId ? { ...p, note } : p)));
  };

  const unpin = (exhibitId: string) => {
    savePins(pins.filter((p) => p.exhibitId !== exhibitId));
  };

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Hearing &amp; Interview Prep Mode ({pins.length}/20 Key Exhibits)</h2>
            <p className="panel-subtitle">
              Pin up to 20 key exhibits with talking points for fast courtroom or lawyer-meeting
              reference. Reference tool only — not legal advice.
            </p>
          </div>
          <div className="actions">
            <select
              className="select select-compact"
              aria-label="Select exhibit to pin"
              value={selectedExhibitId}
              onChange={(e) => setSelectedExhibitId(e.target.value)}
            >
              <option value="">Choose exhibit to pin…</option>
              {activeExhibits
                .filter((ex) => !pins.some((p) => p.exhibitId === ex.id))
                .map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} — {ex.fileName}
                  </option>
                ))}
            </select>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedExhibitId || pins.length >= 20}
              onClick={pinExhibit}
            >
              <Pin size={14} /> Pin Key Exhibit
            </button>
          </div>
        </header>

        {pins.length === 0 ? (
          <div className="empty-state">
            No key exhibits pinned yet. Select an exhibit above to build your hearing talking-points
            sheet.
          </div>
        ) : (
          <div className="check-list">
            {pins.map((p) => {
              const ex = exhibits.find((e) => e.id === p.exhibitId);
              if (!ex) return null;
              return (
                <div key={p.exhibitId} className="check-row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: '1 1 340px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="badge badge-accent">{ex.code}</span>
                      <strong>{ex.fileName}</strong>
                      {ex.date && <span className="text-muted input-mono">({ex.date})</span>}
                    </div>
                    <input
                      className="input"
                      aria-label={`Talking-point note for ${ex.code}`}
                      placeholder="Short talking-point note (e.g. 'Shows school attendance drop in Term 2')…"
                      value={p.note}
                      onChange={(e) => updateNote(p.exhibitId, e.target.value)}
                    />
                  </div>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void onPreviewExhibit(ex)}
                    >
                      <Eye size={13} aria-hidden="true" /> Preview
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon"
                      aria-label={`Unpin ${ex.code}`}
                      title="Unpin"
                      onClick={() => unpin(p.exhibitId)}
                    >
                      <PinOff size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="law-grid">
        <section className="panel">
          <header className="panel-header">
            <h3 className="panel-title">FCFCOA Pre-Hearing &amp; Filing Checklist</h3>
          </header>
          <div className="check-list">
            {PRE_HEARING_ITEMS.map((item) => {
              const done = Boolean(checked[item]);
              return (
                <button
                  key={item}
                  type="button"
                  className="check-row"
                  style={{ cursor: 'pointer', textAlign: 'left' }}
                  onClick={() => toggleCheck(item)}
                >
                  <div className="check-row-main">
                    {done ? (
                      <CheckSquare size={16} className="icon-ok" />
                    ) : (
                      <Square size={16} className="text-muted" />
                    )}
                    <span style={{ textDecoration: done ? 'line-through' : 'none' }}>
                      {item}
                      {item.startsWith('s 60I') && (
                        <HelpTip
                          label="s 60I Certificate"
                          tip="A certificate from a registered family dispute resolution practitioner confirming you attempted mediation (or are exempt)."
                        />
                      )}
                      {item.startsWith('Harman') && (
                        <HelpTip
                          label="Harman Undertaking"
                          tip="A court rule (Rule 6.27) forbidding reuse of subpoenaed or disclosed documents outside this case without leave."
                        />
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <header className="panel-header">
            <h3 className="panel-title">Plain-English Jargon &amp; AU Support</h3>
          </header>
          <div className="check-list" style={{ marginBottom: 12 }}>
            {GLOSSARY_TERMS.map((t) => (
              <span className="glossary-term" key={t.term}>
                <strong>{t.term}</strong>{' '}
                <HelpTip label={t.term} tip={t.tip} />
              </span>
            ))}
          </div>
          <div>
            <ul className="support-list">
              {AU_HELPLINES.map((helpline) => (
                <li key={helpline.phone}>
                  <a href={helpline.href} className={helpline.phoneClass}>{helpline.phone}</a>
                  <span className="support-label">{helpline.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
