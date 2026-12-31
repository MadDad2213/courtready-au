import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Eye,
  FileArchive,
  FileDown,
  FolderCheck,
  FolderOutput,
  Info,
  XCircle,
} from 'lucide-react';
import { HelpTip } from './HelpTip';
import { formatAuTimestamp, localTimestamp } from './auDate';
import { isFileSystemAccessSupported } from './fileSystem';
import {
  buildExpectedPortalParts,
  buildPortalFilingSummary,
  runPortalChecks,
  type PortalCheckReport,
} from './portalChecks';
import type { ExhibitItem, FilingDivision, MatterConfig, PortalPartRecord } from './types';

interface PortalTabProps {
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  estimatedParts: number;
  isBusy: boolean;
  exportFolderName: string | null;
  exportFolderPermission: PermissionState | 'unknown';
  onPickExportFolder: () => Promise<void>;
  onClearExportFolder: () => Promise<void>;
  onExportPdf: (saveToFolder: boolean) => Promise<void>;
  onExportZip: (saveToFolder: boolean) => Promise<void>;
  onPreviewIndex: () => Promise<void>;
  onChangeDivision: (division: FilingDivision) => void;
  onUpdatePortalParts: (parts: PortalPartRecord[]) => void;
  onSplit30Mb: () => void;
  onSanitizeFilenames: () => Promise<void>;
}

const PRE_UPLOAD_KEY = 'courtready-comcourts-preupload';

const PRE_UPLOAD_ITEMS: Array<{ id: string; label: string; hint: string }> = [
  {
    id: 'redacted',
    label: 'Sensitive numbers redacted',
    hint: 'Bank account numbers, TFNs, Medicare numbers, and any restricted addresses are blacked out.',
  },
  {
    id: 'labels',
    label: 'Annexure labels match my affidavit',
    hint: 'Every EX-1 / EX-A label in your Index of Annexures matches the exact code written in your affidavit.',
  },
  {
    id: 'size',
    label: 'Every PDF part is under 30 MB',
    hint: 'ComCourts rejects files over 30 MB (if your bundle is larger, set Split Limit to 30 MB under More Options on Bundle & Exhibits).',
  },
  {
    id: 'preview',
    label: 'Opened the exported PDF to check first page & bookmarks',
    hint: 'Verify the cover page, page numbers, and PDF bookmark sidebar look right before uploading.',
  },
];

export function PortalTab({
  matter,
  exhibits,
  estimatedParts,
  isBusy,
  exportFolderName,
  exportFolderPermission,
  onPickExportFolder,
  onClearExportFolder,
  onExportPdf,
  onExportZip,
  onPreviewIndex,
  onChangeDivision,
  onUpdatePortalParts,
  onSplit30Mb,
  onSanitizeFilenames,
}: PortalTabProps) {
  const [report, setReport] = useState<PortalCheckReport | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [checkAttempt, setCheckAttempt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [preUploadChecks, setPreUploadChecks] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(PRE_UPLOAD_KEY) || '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const fsSupported = isFileSystemAccessSupported();

  const togglePreUploadCheck = (id: string) => {
    setPreUploadChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(PRE_UPLOAD_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const preUploadDoneCount = PRE_UPLOAD_ITEMS.filter((i) => preUploadChecks[i.id]).length;

  const activeExhibits = exhibits.filter((e) => !e.excluded);
  const activeCount = activeExhibits.length;
  const activeTotalBytes = activeExhibits.reduce((sum, e) => sum + e.sizeBytes, 0);
  const activeTotalMb = activeTotalBytes / (1024 * 1024);
  const isLargeBundle = activeTotalMb >= 30 || activeCount >= 50;
  const parts = buildExpectedPortalParts(matter, estimatedParts);

  useEffect(() => {
    let active = true;
    runPortalChecks(matter, exhibits).then(
      (res) => {
        if (!active) return;
        setReport(res);
        setCheckError(null);
      },
      (err: unknown) => {
        if (!active) return;
        // Never leave an earlier result on screen as if it were current
        setReport(null);
        setCheckError(err instanceof Error ? err.message : 'The checks could not run.');
      },
    );
    return () => {
      active = false;
    };
  }, [matter, exhibits, checkAttempt]);

  const handleTogglePart = (partName: string, uploaded: boolean) => {
    const now = uploaded ? localTimestamp() : '';
    const next = parts.map((p) =>
      p.partName === partName ? { ...p, uploaded, uploadedAt: uploaded ? p.uploadedAt || now : '' } : p,
    );
    onUpdatePortalParts(next);
  };

  const handleReceiptChange = (partName: string, receiptNumber: string) => {
    const next = parts.map((p) => (p.partName === partName ? { ...p, receiptNumber } : p));
    onUpdatePortalParts(next);
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildPortalFilingSummary(matter, parts));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Before You Upload to ComCourts</h2>
            <p className="panel-subtitle">
              A quick 4-step check for peace of mind before submitting your PDF.
            </p>
          </div>
          <span className={`badge ${preUploadDoneCount === PRE_UPLOAD_ITEMS.length ? 'badge-ok' : 'badge-warn'}`}>
            {preUploadDoneCount} / {PRE_UPLOAD_ITEMS.length} checked
          </span>
        </header>
        <div className="comcourts-checklist">
          {PRE_UPLOAD_ITEMS.map((item) => {
            const checked = Boolean(preUploadChecks[item.id]);
            return (
              <label
                key={item.id}
                className={`comcourts-check-item ${checked ? 'checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePreUploadCheck(item.id)}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.84375rem' }}>{item.label}</div>
                  <div className="text-muted" style={{ fontSize: '0.78125rem' }}>
                    {item.hint}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Export &amp; Save to Disk</h2>
            <p className="panel-subtitle">
              Generate court-ready merged PDF, smart-split parts (&le; 30 MB), or ZIP archive
              locally in your browser.
            </p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn"
              onClick={() => void onPreviewIndex()}
              disabled={isBusy || activeCount === 0}
            >
              <Eye size={14} /> Preview Index
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void onExportPdf(Boolean(exportFolderName))}
              disabled={isBusy || activeCount === 0}
            >
              <FileDown size={14} />
              {exportFolderName
                ? matter.maxPartMb > 0
                  ? 'Save Split PDFs to Folder'
                  : 'Save Merged PDF to Folder'
                : matter.maxPartMb > 0
                  ? `Export Split PDFs (<= ${matter.maxPartMb} MB)`
                  : 'Export Merged PDF'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => void onExportZip(Boolean(exportFolderName))}
              disabled={isBusy || activeCount === 0}
            >
              <FileArchive size={14} /> {exportFolderName ? 'Save ZIP to Folder' : 'Export ZIP'}
            </button>
          </div>
        </header>

        {isLargeBundle && (
          <div className="banner banner-warn" role="note" style={{ marginTop: 10 }}>
            <AlertTriangle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Large bundle ({activeTotalMb.toFixed(1)} MB across {activeCount} files):</strong>{' '}
              Everything merges locally in browser memory. On older phones this can feel slow or
              close the tab — consider setting <strong>Split Limit</strong> (Bundle &amp; Exhibits, under More Options) to{' '}
              <strong>20–25 MB</strong>{' '}
              or exporting on a laptop/desktop.
            </span>
          </div>
        )}

        <div className="disk-export-bar">
          {fsSupported ? (
            <>
              <div className="disk-export-info">
                <FolderOutput size={16} />
                {exportFolderName ? (
                  <span>
                    Output folder: <strong>{exportFolderName}</strong>{' '}
                    <span
                      className={`badge ${
                        exportFolderPermission === 'granted' ? 'badge-ok' : 'badge-warn'
                      }`}
                    >
                      {exportFolderPermission === 'granted'
                        ? 'Write Ready'
                        : 'Re-grant on save'}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted">
                    No output folder selected — exports will use your browser save dialog /
                    Downloads.
                  </span>
                )}
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => void onPickExportFolder()}
                  disabled={isBusy}
                >
                  <FolderCheck size={14} />{' '}
                  {exportFolderName ? 'Change Output Folder' : 'Choose Output Folder'}
                </button>
                {exportFolderName && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => void onClearExportFolder()}
                    disabled={isBusy}
                  >
                    Use Browser Download
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="disk-export-info">
              <Info size={15} />
              <span className="text-muted">
                Direct folder writing requires Edge or Chrome. Standard browser download fallback is
                active.
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">ComCourts Readiness &amp; Division Rules</h2>
            <p className="panel-subtitle">
              Real-time validation against Commonwealth Courts Portal technical caps and FCFCOA
              Rule 5.08
              <HelpTip
                label="Rule 5.08"
                tip="FCFCOA rule capping interim/interlocutory affidavits at 10 pages and 5 annexures (Div 2) or 25 pages and 10 annexures (Div 1)."
              />
              .
            </p>
          </div>
          <a
            href="https://www.comcourts.gov.au/"
            target="_blank"
            rel="noreferrer"
            className="btn"
          >
            <ExternalLink size={14} /> Open ComCourts Portal
          </a>
        </header>

        <div className="options-row" style={{ marginTop: 0, paddingTop: 0, borderTop: 0, marginBottom: 12 }}>
          <label className="inline-control">
            Filing Mode (Rule 5.08):
            <HelpTip
              label="Rule 5.08"
              tip="FCFCOA rule capping interim/interlocutory affidavits at 10 pages and 5 annexures (Div 2) or 25 pages and 10 annexures (Div 1)."
            />
            <select
              className="select select-compact"
              aria-label="Filing mode (Rule 5.08)"
              value={matter.filingDivision}
              onChange={(e) => onChangeDivision(e.target.value as FilingDivision)}
            >
              <option value="div2">Division 2 Interlocutory (max 10 pp / 5 annexures)</option>
              <option value="div1">Division 1 Interlocutory (max 25 pp / 10 annexures)</option>
              <option value="final">Final Hearing / Tender Bundle / Exemption</option>
            </select>
            <HelpTip
              label="Tender Bundle"
              tip="An indexed PDF folder of all documents you plan to rely on at a hearing or trial."
            />
          </label>
        </div>

        <div className="check-list">
          {!report && !checkError && (
            <div className="empty-state">Running ComCourts checks…</div>
          )}
          {checkError && (
            <div className="banner banner-error" role="alert">
              <span>Checks not run. {checkError}</span>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setCheckError(null);
                  setCheckAttempt((n) => n + 1);
                }}
              >
                Try Again
              </button>
            </div>
          )}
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
                  <button type="button" className="btn btn-primary" onClick={onSplit30Mb}>
                    Set 30 MB Split
                  </button>
                )}
                {item.quickFix === 'sanitize-names' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void onSanitizeFilenames()}
                  >
                    Fix &amp; / &apos;
                  </button>
                )}
              </div>
            ))}
        </div>
      </section>

      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">ComCourts Handoff Tracker</h2>
            <p className="panel-subtitle">
              Track uploaded PDF parts and filing receipt numbers for your matter record.
            </p>
          </div>
          <button type="button" className="btn" onClick={() => void handleCopySummary()}>
            <ClipboardCopy size={13} /> {copied ? 'Copied Summary' : 'Copy Filing Summary'}
          </button>
        </header>

        <div className="info-note" style={{ marginBottom: 10 }}>
          <Info size={14} />
          <span>
            {matter.maxPartMb > 0
              ? 'Upload 00_Index.pdf first, then Part_1, Part_2, etc. in sequence under the same document group.'
              : 'Single merged bundle mode active. Confirm total file size is under 30 MB before uploading.'}
          </span>
        </div>

        <div className="check-list">
          {parts.map((part) => (
            <div key={part.partName} className="check-row tracker-row">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={part.uploaded}
                  onChange={(e) => handleTogglePart(part.partName, e.target.checked)}
                />
                <span className="input-mono" style={{ fontSize: '0.78125rem' }}>
                  {part.partName}
                </span>
              </label>
              <input
                className="input input-mono"
                placeholder="Receipt / Filing Ref…"
                aria-label={`Receipt number for ${part.partName}`}
                value={part.receiptNumber}
                onChange={(e) => handleReceiptChange(part.partName, e.target.value)}
              />
              <span className="check-detail tabular-nums">
                {part.uploaded ? `Uploaded ${formatAuTimestamp(part.uploadedAt)}` : 'Pending upload'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
