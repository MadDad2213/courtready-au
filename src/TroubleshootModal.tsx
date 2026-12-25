import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { db } from './db';
import { hasForbiddenPortalChars } from './portalChecks';
import { findDuplicateHashes, getUnconfirmedRestricted } from './safety';
import type { ExhibitItem, MatterConfig } from './types';

type DiagStatus = 'pass' | 'warn' | 'fail';

interface DiagCheck {
  id: string;
  title: string;
  status: DiagStatus;
  detail: string;
  fixAction?:
    | 'exclude-restricted'
    | 'remove-dupes'
    | 'sanitize-names'
    | 'split-30'
    | 'auto-renumber';
  fixLabel?: string;
}

interface TroubleshootModalProps {
  open: boolean;
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  onClose: () => void;
  onExcludeRestricted: () => Promise<void>;
  onRemoveDuplicates: () => Promise<void>;
  onSanitizeFilenames: () => Promise<void>;
  onSplit30Mb: () => void;
  onAutoRenumber: () => Promise<void>;
}

const FAQ_ITEMS = [
  {
    q: 'Blank PDF preview in modal',
    a: 'Some browsers block inline PDF plugins inside iframes or when strict privacy extensions are active. Try Export PDF directly, or open the downloaded file in your system PDF viewer.',
  },
  {
    q: 'Upload rejected by Commonwealth Courts Portal',
    a: 'Verify each Part is <= 30 MB, filenames do not contain "&" or "\'", PDFs are not password-protected or PDF Portfolios, and interlocutory counts fit Rule 5.08.',
  },
  {
    q: 'Stamp clipped or sideways on scanned PDFs',
    a: 'CourtReady AU reads CropBox origins and page rotation angles. If a scan has tight margins, increase Margin (pt) to 28-36 pt or switch Stamp Position between Top-Right and Bottom-Right.',
  },
  {
    q: 'Will I lose data if browser storage is cleared?',
    a: 'Yes. Everything is stored locally in browser IndexedDB. Clearing site data removes stored PDFs. Use "Export JSON" regularly to keep a metadata backup alongside your original source folder.',
  },
  {
    q: 'How to back up and restore matters',
    a: 'Click "Export JSON" in the Matter bar to save matter details and exhibit metadata (zero binary PDFs). After importing JSON into a new session, re-drop your source PDF/image files.',
  },
];

export function TroubleshootModal({
  open,
  matter,
  exhibits,
  onClose,
  onExcludeRestricted,
  onRemoveDuplicates,
  onSanitizeFilenames,
  onSplit30Mb,
  onAutoRenumber,
}: TroubleshootModalProps) {
  const [checks, setChecks] = useState<DiagCheck[]>([]);
  const [running, setRunning] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const computeDiagnostics = useCallback(async (): Promise<DiagCheck[]> => {
    const out: DiagCheck[] = [];

    // 1. IndexedDB / Dexie storage health
    try {
      const openDb = db.isOpen();
      const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
      const usedMb = est?.usage ? (est.usage / (1024 * 1024)).toFixed(1) : '?';
      const quotaMb = est?.quota ? (est.quota / (1024 * 1024)).toFixed(0) : '?';
      out.push({
        id: 'dexie-health',
        title: 'IndexedDB / Dexie Storage Health',
        status: openDb ? 'pass' : 'fail',
        detail: openDb
          ? `Database open. Using ~${usedMb} MB of ~${quotaMb} MB browser quota.`
          : 'Dexie database is not open.',
      });
    } catch {
      out.push({
        id: 'dexie-health',
        title: 'IndexedDB / Dexie Storage Health',
        status: 'warn',
        detail: 'Could not query browser storage quota.',
      });
    }

    // 2. File integrity, CropBox & Rotation scan
    const broken: string[] = [];
    const rotatedOrOffset: string[] = [];
    for (const ex of exhibits) {
      if (!ex.data || ex.data.byteLength === 0) {
        broken.push(`${ex.fileName} (empty binary)`);
        continue;
      }
      if (ex.kind === 'pdf') {
        try {
          const doc = await PDFDocument.load(ex.data, { ignoreEncryption: false });
          const p0 = doc.getPage(0);
          const crop = p0.getCropBox();
          const rot = p0.getRotation().angle;
          if (rot !== 0 || crop.x !== 0 || crop.y !== 0) {
            rotatedOrOffset.push(`${ex.code} (rot=${rot}°, origin=${Math.round(crop.x)},${Math.round(crop.y)})`);
          }
        } catch {
          broken.push(`${ex.fileName} (encrypted/unreadable)`);
        }
      }
    }

    out.push({
      id: 'integrity',
      title: 'Exhibit Binary & PDF Integrity',
      status: broken.length > 0 ? 'fail' : 'pass',
      detail:
        broken.length > 0
          ? `Unreadable/encrypted: ${broken.join(', ')}.`
          : `All ${exhibits.length} exhibit file(s) readable.`,
    });

    out.push({
      id: 'cropbox-rotation',
      title: 'Rotated / Non-Zero CropBox Pages',
      status: rotatedOrOffset.length > 0 ? 'warn' : 'pass',
      detail:
        rotatedOrOffset.length > 0
          ? `Detected on ${rotatedOrOffset.join('; ')} — handled automatically by CropBox/rotation-aware stamping.`
          : 'All PDFs have standard 0° rotation and (0,0) origin.',
    });

    // 3. Duplicates
    const dupes = findDuplicateHashes(exhibits);
    out.push({
      id: 'duplicates',
      title: 'Duplicate SHA-256 Content',
      status: dupes.size > 0 ? 'warn' : 'pass',
      detail:
        dupes.size > 0
          ? `${dupes.size} duplicate hash group(s) found.`
          : 'No duplicate file payloads.',
      fixAction: dupes.size > 0 ? 'remove-dupes' : undefined,
      fixLabel: 'Remove duplicates (keep first)',
    });

    // 4. Restricted gate
    const restrictedUnconfirmed = getUnconfirmedRestricted(exhibits);
    out.push({
      id: 'restricted',
      title: 'Restricted-Document Gate',
      status: restrictedUnconfirmed.length > 0 ? 'warn' : 'pass',
      detail:
        restrictedUnconfirmed.length > 0
          ? `${restrictedUnconfirmed.length} restricted-flagged file(s) currently included.`
          : 'No unconfirmed restricted documents included.',
      fixAction: restrictedUnconfirmed.length > 0 ? 'exclude-restricted' : undefined,
      fixLabel: 'Exclude all restricted',
    });

    // 5. Portal readiness (size + filenames)
    const active = exhibits.filter((e) => !e.excluded);
    const totalBytes = active.reduce((s, e) => s + e.sizeBytes, 0);
    const needsSplit = matter.maxPartMb === 0 && totalBytes > 30 * 1024 * 1024;
    out.push({
      id: 'portal-size',
      title: 'Portal 30 MB Size Cap',
      status: needsSplit ? 'warn' : 'pass',
      detail: needsSplit
        ? `Bundle is ${(totalBytes / (1024 * 1024)).toFixed(1)} MB with "No limit".`
        : matter.maxPartMb > 0
          ? `Split cap set to <= ${matter.maxPartMb} MB.`
          : 'Bundle size within 30 MB.',
      fixAction: needsSplit ? 'split-30' : undefined,
      fixLabel: 'Switch split cap to 30 MB',
    });

    const badNames = active.filter((e) => hasForbiddenPortalChars(e.fileName));
    const badFileNo = hasForbiddenPortalChars(matter.fileNumber);
    out.push({
      id: 'portal-names',
      title: "Portal Filename Check (& and ')",
      status: badNames.length > 0 || badFileNo ? 'warn' : 'pass',
      detail:
        badNames.length > 0 || badFileNo
          ? `Found "&" or "'" in ${badFileNo ? 'File Number ' : ''}${badNames.length} filename(s).`
          : 'No forbidden characters detected.',
      fixAction: badNames.length > 0 || badFileNo ? 'sanitize-names' : undefined,
      fixLabel: 'Sanitize filenames',
    });

    // 6. Code sequence check
    const hasEmptyCode = exhibits.some((e) => !e.code.trim());
    out.push({
      id: 'codes',
      title: 'Exhibit Code Sequence',
      status: hasEmptyCode ? 'warn' : 'pass',
      detail: hasEmptyCode
        ? 'Some exhibits have blank codes.'
        : `${exhibits.length} exhibit code(s) present.`,
      fixAction: exhibits.length > 0 ? 'auto-renumber' : undefined,
      fixLabel: 'Auto-renumber exhibits',
    });

    return out;
  }, [exhibits, matter.fileNumber, matter.maxPartMb]);

  const runDiagnostics = useCallback(async () => {
    setRunning(true);
    const out = await computeDiagnostics();
    setChecks(out);
    setRunning(false);
  }, [computeDiagnostics]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    computeDiagnostics().then((out) => {
      if (active) setChecks(out);
    });
    return () => {
      active = false;
    };
  }, [open, computeDiagnostics]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleQuickFix = async (action: DiagCheck['fixAction']) => {
    if (action === 'exclude-restricted') await onExcludeRestricted();
    else if (action === 'remove-dupes') await onRemoveDuplicates();
    else if (action === 'sanitize-names') await onSanitizeFilenames();
    else if (action === 'split-30') onSplit30Mb();
    else if (action === 'auto-renumber') await onAutoRenumber();
    await runDiagnostics();
  };

  const handleExportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      note: 'Metadata-only diagnostic report (zero PDF binaries).',
      matter: {
        fileNumber: matter.fileNumber,
        bundleTitle: matter.bundleTitle,
        filingDivision: matter.filingDivision,
        maxPartMb: matter.maxPartMb,
        exhibitCount: exhibits.length,
      },
      checks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'courtready_diagnostic_report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Troubleshooting">
      <div className="modal-card" style={{ height: 'min(88vh, 840px)' }}>
        <div className="modal-header">
          <strong>Interactive Troubleshooting &amp; Diagnostics</strong>
          <div className="actions">
            <button
              type="button"
              className="btn"
              onClick={() => void runDiagnostics()}
              disabled={running}
            >
              <RefreshCw size={13} /> Re-run Checks
            </button>
            <button type="button" className="btn" onClick={handleExportReport}>
              <Download size={13} /> Export Diagnostic (.json)
            </button>
            <button type="button" className="btn btn-icon" aria-label="Close" onClick={onClose} title="Close (Esc)">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Live System &amp; Bundle Checks</span>
            </div>
            <div className="check-list">
              {checks.map((c) => (
                <div key={c.id} className="check-row">
                  <div className="check-row-main">
                    {c.status === 'pass' && <CheckCircle2 size={15} className="icon-ok" />}
                    {c.status === 'warn' && <AlertTriangle size={15} className="icon-warn" />}
                    {c.status === 'fail' && <XCircle size={15} className="icon-danger" />}
                    <div>
                      <div className="check-label-title">{c.title}</div>
                      <div className="check-detail">{c.detail}</div>
                    </div>
                  </div>
                  {c.fixAction && c.fixLabel && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void handleQuickFix(c.fixAction)}
                    >
                      {c.fixLabel}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Common Issues &amp; Fixes</span>
            </div>
            <div className="check-list">
              {FAQ_ITEMS.map((item, idx) => {
                const expanded = openFaq === idx;
                return (
                  <div key={item.q} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      onClick={() => setOpenFaq(expanded ? null : idx)}
                    >
                      {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <span>{item.q}</span>
                    </button>
                    {expanded && <div className="faq-body">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
