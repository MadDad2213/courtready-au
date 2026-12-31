import { useEffect, useState } from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import { HelpTip } from './HelpTip';
import {
  exportChainOfCustodyPdf,
  inspectExhibitIntegrity,
  type ExhibitIntegrityMetadata,
} from './integrity';
import type { ExhibitItem, MatterConfig } from './types';
import { DialogQuickExit } from './DialogQuickExit';

interface IntegrityModalProps {
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  exhibit: ExhibitItem | null;
  onClose: () => void;
  onToggleHarman: (exhibit: ExhibitItem) => void;
}

export function IntegrityModal({
  matter,
  exhibits,
  exhibit,
  onClose,
  onToggleHarman,
}: IntegrityModalProps) {
  const [meta, setMeta] = useState<ExhibitIntegrityMetadata | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [inspectAttempt, setInspectAttempt] = useState(0);

  useEffect(() => {
    if (!exhibit) return;
    let active = true;
    inspectExhibitIntegrity(exhibit).then((res) => {
      if (active) setMeta(res);
    });
    return () => {
      active = false;
    };
  }, [exhibit, inspectAttempt]);

  useEffect(() => {
    if (!exhibit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exhibit, onClose]);

  if (!exhibit) return null;

  const handleExportCertificate = async () => {
    setExportError(null);
    let bytes: Uint8Array;
    try {
      bytes = await exportChainOfCustodyPdf(matter, exhibits);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to export the certificate.');
      return;
    }
    const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chain-of-custody-certificate.pdf';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="modal-card"
        style={{ height: 'auto', maxHeight: '85vh' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="integrity-title"
      >
        <header className="modal-header">
          <strong id="integrity-title">
            <ShieldCheck size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            Evidence Integrity &amp; Metadata — {exhibit.code}
          </strong>
          <div className="actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleExportCertificate()}
            >
              <Download size={13} /> Export Chain of Custody PDF
            </button>
            <DialogQuickExit />
            <button type="button" className="btn btn-icon" aria-label="Close" onClick={onClose} title="Close (Esc)">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="modal-body" style={{ padding: 16, overflowY: 'auto' }}>
          {exportError && (
            <div className="banner banner-error" role="alert" style={{ marginBottom: 12 }}>
              {exportError}
            </div>
          )}
          {meta?.metadataLoadError && (
            <div className="banner banner-error" role="alert">
              <span>PDF metadata not checked. {meta.metadataLoadError}</span>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setMeta(null);
                  setInspectAttempt((n) => n + 1);
                }}
              >
                Try Again
              </button>
            </div>
          )}
          {!meta ? (
            <div className="empty-state">Inspecting metadata…</div>
          ) : (
            <div className="check-list">
              <div className="check-row">
                <div>
                  <div className="check-label-title">Filename &amp; Kind</div>
                  <div className="check-detail input-mono">
                    {meta.fileName} ({meta.kind.toUpperCase()}, {meta.pageCount} pg)
                  </div>
                </div>
              </div>
              <div className="check-row">
                <div>
                  <div className="check-label-title">SHA-256 Fingerprint</div>
                  <div className="check-detail input-mono" style={{ wordBreak: 'break-all' }}>
                    {meta.sha256 || 'Not computed'}
                  </div>
                </div>
              </div>
              <div className="check-row">
                <div>
                  <div className="check-label-title">Size &amp; Ingested Timestamp</div>
                  <div className="check-detail input-mono tabular-nums">
                    {(meta.sizeBytes / 1024).toFixed(1)} KB · Added {meta.addedAt} UTC
                  </div>
                </div>
              </div>
              {meta.pdfCreator || meta.pdfProducer || meta.pdfCreationDate ? (
                <div className="check-row">
                  <div>
                    <div className="check-label-title">PDF Document Metadata</div>
                    <div className="check-detail">
                      Creator: {meta.pdfCreator || '—'} · Producer: {meta.pdfProducer || '—'} ·
                      Created: {meta.pdfCreationDate || '—'}
                    </div>
                  </div>
                </div>
              ) : null}
              {meta.imageDimensions ? (
                <div className="check-row">
                  <div>
                    <div className="check-label-title">Image Dimensions</div>
                    <div className="check-detail input-mono">{meta.imageDimensions}</div>
                  </div>
                </div>
              ) : null}
              <div className="check-row">
                <div className="check-row-main">
                  <input
                    type="checkbox"
                    id="harman-toggle"
                    checked={Boolean(exhibit.harmanProtected)}
                    onChange={() => onToggleHarman(exhibit)}
                  />
                  <div>
                    <label htmlFor="harman-toggle" className="check-label-title">
                      Harman Undertaking Guard (Subpoenaed / Disclosed Document)
                      <HelpTip
                        label="Harman Undertaking"
                        tip="A court rule (Rule 6.27) forbidding reuse of subpoenaed or disclosed documents outside this case without leave."
                      />
                    </label>
                    <div className="check-detail">
                      Flags this exhibit as obtained under subpoena or compulsory disclosure (Rule
                      6.27). Do not reuse outside these Family Court proceedings without Court
                      leave.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
