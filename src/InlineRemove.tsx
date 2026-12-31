import { useLayoutEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';

interface InlineRemoveProps {
  /** Accessible name of the remove button, e.g. "Remove Trust Deposit". */
  label: string;
  confirmLabel: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

/** Row delete button with an inline confirm step that never drops keyboard focus. */
export function InlineRemove({
  label,
  confirmLabel,
  title,
  open,
  onOpenChange,
  onConfirm,
}: InlineRemoveProps) {
  const removeRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const wasCancelled = useRef(false);

  useLayoutEffect(() => {
    if (open) cancelRef.current?.focus();
    else if (wasCancelled.current) removeRef.current?.focus();
    wasCancelled.current = false;
  }, [open]);

  if (!open) {
    return (
      <button
        ref={removeRef}
        type="button"
        className="btn btn-icon btn-danger"
        data-inline-remove
        aria-label={label}
        title={title}
        onClick={() => onOpenChange(true)}
      >
        <Trash2 size={13} aria-hidden="true" />
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-danger"
        aria-label={confirmLabel}
        onClick={(e) => {
          focusAfterRemoval(e.currentTarget);
          onConfirm();
          onOpenChange(false);
        }}
      >
        Confirm
      </button>
      <button
        ref={cancelRef}
        type="button"
        className="btn"
        onClick={() => {
          wasCancelled.current = true;
          onOpenChange(false);
        }}
      >
        Cancel
      </button>
    </>
  );
}

/** The row is about to go: move to the next row's remove button, then the previous, then the page title. */
function focusAfterRemoval(from: HTMLElement) {
  const others = [...document.querySelectorAll<HTMLElement>('[data-inline-remove]')];
  const next = others.find(
    (el) => from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  const target = next ?? others.at(-1) ?? document.querySelector<HTMLElement>('.page-heading');
  if (target?.matches('.page-heading')) target.tabIndex = -1;
  target?.focus();
}
