import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import {
  buildExpectedPortalParts,
  buildPortalFilingSummary,
  runPortalChecks,
  type PortalCheckReport,
} from './portalChecks';
import type { ExhibitItem, FilingDivision, MatterConfig, PortalPartRecord } from './types';

interface PortalDrawerProps {
  open: boolean;
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  estimatedParts: number;
  onClose: () => void;
  onChangeDivision: (division: FilingDivision) => void;
  onUpdatePortalParts: (parts: PortalPartRecord[]) => void;
  onSplit30Mb: () => void;
  onSanitizeFilenames: () => Promise<void>;
}

export function PortalDrawer({
  open,
  matter,
  exhibits,
  estimatedParts,
  onClose,
  onChangeDivision,
  onUpdatePortalParts,
  onSplit30Mb,
  onSanitizeFilenames,
}: PortalDrawerProps) {
  const [report, setReport] = useState<PortalCheckReport | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    runPortalChecks(matter, exhibits).then((res) => {
      if (active) setReport(res);
    });
    return () => {
      active = false;
    };
  }, [open, matter, exhibits]);

  if (!open) return null;
  const checking = report === null;

  const parts = buildExpectedPortalParts(matter, estimatedParts);

  const portalDateFormatter = new Intl.DateTimeFormat('en-AU', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const formatPortalTimestamp = (date: Date): string =>
    portalDateFormatter.format(date);

  const handlePartChange = (
    partName: string,
    patch: Partial<PortalPartRecord>,
  ) => {
    const next = parts.map((p) => {
      if (p.partName !== partName) return p;
      const updated = { ...p, ...patch };
      if (patch.uploaded === true && !updated.uploadedAt) {
        updated.uploadedAt = formatPortalTimestamp(new Date());
      }
      return updated;
    });
    onUpdatePortalParts(next);
  };

  const handleCopySummary = async () => {
    const text = buildPortalFilingSummary(matter, parts);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Commonwealth Courts Portal Handoff">
      <div className="drawer-panel">
        <div className="modal-header">
          <strong>Commonwealth Courts Portal Handoff</strong>
          <button type="button" className="btn btn-icon" aria-label="Close" onClick={onClose} title="Close (Esc)">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-body">
          <div className="banner banner-progress" style={{ marginBottom: 12 }}>
            <span>
              <Info size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              CourtReady AU cannot log in or auto-upload to <strong>www.comcourts.gov.au</strong>.
              It validates your bundle locally and tracks your manual lodgment.
            </span>
          </div>

          <div className="actions" style={{ marginBottom: 14 }}>
            <a
              className="btn btn-primary"
              href="https://www.comcourts.gov.au"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} /> Open ComCourts Portal
            </a>
            <a
              className="btn"
              href="https://www.fcfcoa.gov.au/pubs/preparing-affidavit"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} /> Preparing Affidavit
            </a>
            <a
              className="btn"
              href="https://www.fcfcoa.gov.au/pubs/fl/preparing-docs-efiling"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} /> eFiling Guide
            </a>
          </div>

          <div className="panel" style={{ marginBottom: 12 }}>
            <div className="panel-header">
              <span className="panel-title">Pre-Filing Portal Validator</span>
              <select
                className="select select-compact"
                aria-label="Filing division rule"
                value={matter.filingDivision}
                onChange={(e) => onChangeDivision(e.target.value as FilingDivision)}
              >
                <option value="final">Final / Exemption (Rule 5.08 N/A)</option>
                <option value="div1">Div 1 Interlocutory (25 pp / 10 annex.)</option>
                <option value="div2">Div 2 Interlocutory (10 pp / 5 annex.)</option>
              </select>
            </div>

            {checking ? (
              <div className="empty-state">Running portal checks…</div>
            ) : (
              <div className="check-list">
                {report?.items.map((item) => (
                  <div key={item.id} className="check-row">
                    <div className="check-row-main">
                      {item.severity === 'pass' && <CheckCircle2 size={15} className="icon-ok" />}
                      {item.severity === 'warn' && <AlertTriangle size={15} className="icon-warn" />}
                      {item.severity === 'fail' && <XCircle size={15} className="icon-danger" />}
                      <div>
                        <div className="check-label-title">{item.label}</div>
                        <div className="check-detail">{item.detail}</div>
                      </div>
                    </div>
                    {item.quickFix === 'split-30' && (
                      <button type="button" className="btn" onClick={onSplit30Mb}>
                        Split &lt;= 30 MB
                      </button>
                    )}
                    {item.quickFix === 'sanitize-names' && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => void onSanitizeFilenames()}
                      >
                        Sanitize Names
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Per-Part Upload Tracker (Saved Locally)</span>
              <button type="button" className="btn" onClick={() => void handleCopySummary()}>
                <ClipboardCopy size={14} /> {copied ? 'Copied!' : 'Copy Filing Summary'}
              </button>
            </div>

            <div className="check-list">
              {parts.map((part) => (
                <div key={part.partName} className="tracker-row">
                  <label className="check-label" style={{ minWidth: 190 }}>
                    <input
                      type="checkbox"
                      checked={part.uploaded}
                      onChange={(e) =>
                        handlePartChange(part.partName, { uploaded: e.target.checked })
                      }
                    />
                    <span className="input-mono" style={{ fontSize: '0.78125rem' }}>
                      {part.partName}
                    </span>
                  </label>
                  <input
                    className="input input-mono"
                    aria-label={`Receipt or lodgment number for ${part.partName}`}
                    placeholder="Receipt / Lodgment #…"
                    value={part.receiptNumber}
                    onChange={(e) =>
                      handlePartChange(part.partName, { receiptNumber: e.target.value })
                    }
                  />
                  <input
                    className="input input-mono"
                    aria-label={`Uploaded date and time for ${part.partName}`}
                    placeholder="Date / Time…"
                    value={part.uploadedAt}
                    onChange={(e) =>
                      handlePartChange(part.partName, { uploadedAt: e.target.value })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
