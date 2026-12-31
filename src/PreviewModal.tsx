import { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';
import { DialogQuickExit } from './DialogQuickExit';

interface PreviewModalProps {
  title: string;
  pdfBytes: Uint8Array | null;
  onClose: () => void;
}

export function PreviewModal({ title, pdfBytes, onClose }: PreviewModalProps) {
  const blobUrl = useMemo(() => {
    if (!pdfBytes) return null;
    return URL.createObjectURL(
      new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
    );
  }, [pdfBytes]);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  useEffect(() => {
    if (!pdfBytes) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pdfBytes, onClose]);

  if (!pdfBytes) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-card">
        <div className="modal-header">
          <strong>{title}</strong>
          <DialogQuickExit />
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close preview"
            title="Close (Esc)"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">
          {blobUrl ? (
            <iframe title={title} src={blobUrl} className="preview-frame" />
          ) : (
            <div className="empty-state">Rendering preview…</div>
          )}
        </div>
      </div>
    </div>
  );
}
