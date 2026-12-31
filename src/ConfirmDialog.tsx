import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { DialogQuickExit } from './DialogQuickExit';

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  children: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  /** Optional safer alternative, e.g. saving a backup first. */
  alternative?: { label: string; onClick: () => void };
}

/** Native modal dialog: the browser handles focus trapping, focus return and Esc. */
export function ConfirmDialog({
  title,
  confirmLabel,
  children,
  onConfirm,
  onCancel,
  alternative,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  // Layout effect: close() must run before React removes the dialog, or focus is not returned
  useLayoutEffect(() => {
    const el = ref.current;
    el?.showModal();
    cancelRef.current?.focus(); // start on the safe choice, not Quick Exit
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-body"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <div className="confirm-dialog-head">
        <h2 id="confirm-dialog-title">{title}</h2>
        <DialogQuickExit />
      </div>
      <div id="confirm-dialog-body">{children}</div>
      <div className="confirm-dialog-actions">
        <button type="button" className="btn" ref={cancelRef} onClick={onCancel}>
          Cancel
        </button>
        {alternative && (
          <button type="button" className="btn" onClick={alternative.onClick}>
            {alternative.label}
          </button>
        )}
        <button type="button" className="btn confirm-dialog-danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
