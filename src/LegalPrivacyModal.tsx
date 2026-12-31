import { useEffect } from 'react';
import { Lock, X } from 'lucide-react';
import { DialogQuickExit } from './DialogQuickExit';
import { isTauriRuntime } from './site/router';

interface LegalPrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function LegalPrivacyModal({ open, onClose }: LegalPrivacyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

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
        aria-labelledby="privacy-title"
      >
        <header className="modal-header">
          <strong id="privacy-title">
            <Lock size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            Privacy Policy &amp; Terms (Plain English)
          </strong>
          <DialogQuickExit />
          <button type="button" className="btn btn-icon" aria-label="Close" onClick={onClose} title="Close (Esc)">
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="modal-body" style={{ padding: 18, overflowY: 'auto' }}>
          <div className="check-list">
            <div className="check-row">
              <div>
                <div className="check-label-title">Zero Uploads &amp; Zero Tracking</div>
                <div className="check-detail">
                  CourtReady AU runs 100% locally in your browser. Your PDFs, images, timelines,
                  notes, and financial ledgers are stored only on your device (IndexedDB and
                  localStorage). No files, analytics, or telemetry are ever sent to any server.
                </div>
              </div>
            </div>
            <div className="check-row">
              <div>
                <div className="check-label-title">Not Legal Advice</div>
                <div className="check-detail">
                  Checklists, legislation summaries, reverse hearing templates, and ComCourts
                  validators are general reference tools only. They are not legal advice. Always
                  verify current rules on official legislation sites or with a qualified Australian
                  legal practitioner.
                </div>
              </div>
            </div>
            <div className="check-row">
              <div>
                <div className="check-label-title">Not Affiliated with the FCFCOA</div>
                <div className="check-detail">
                  CourtReady AU is an independent local-first tool and is not affiliated with,
                  endorsed by, or operated by the Federal Circuit and Family Court of Australia or
                  the Commonwealth Courts Portal.
                </div>
              </div>
            </div>
            <div className="check-row">
              <div>
                <div className="check-label-title">Your Backups &amp; Device Safety</div>
                <div className="check-detail">
                  Clearing browser site data deletes local IndexedDB storage. Use the password-protected{' '}
                  <code>.courtready</code> encrypted backup feature regularly to save a full copy
                  of your matter and exhibits.
                </div>
              </div>
            </div>
            {!isTauriRuntime() && (
              <p style={{ margin: 0 }}>
                <a href="/privacy" target="_blank" rel="noopener noreferrer">
                  Read the full privacy policy (opens in a new tab)
                </a>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
