export const QUICK_EXIT_URL = 'https://www.bom.gov.au/';
export const DOUBLE_ESC_MS = 450;

/** Leave immediately, replacing this page in the tab's history. */
export function quickExit(): void {
  window.location.replace(QUICK_EXIT_URL);
}

export interface EscPress {
  /** Key auto-repeat from holding Esc down. */
  repeat: boolean;
  /** This press will close or clear something on screen. */
  dismisses: boolean;
  /** Milliseconds timestamp. */
  at: number;
}

/**
 * Tracks Esc presses and returns true when two deliberate presses land close together.
 * A press that closes a dialog, tooltip or filter never counts towards leaving the site.
 */
export function createDoubleEscDetector(windowMs = DOUBLE_ESC_MS) {
  let lastAt: number | null = null;
  return ({ repeat, dismisses, at }: EscPress): boolean => {
    if (repeat) return false;
    if (dismisses) {
      lastAt = null;
      return false;
    }
    const isDouble = lastAt !== null && at - lastAt < windowMs;
    lastAt = isDouble ? null : at;
    return isDouble;
  };
}

/** Must run before the dialog's own Esc handler, while the dialog is still in the DOM. */
export function escWillDismissSomething(target: EventTarget | null): boolean {
  if (
    document.querySelector(
      '[role="dialog"]:not(.privacy-cover), dialog[open], .helptip-popover, .topbar-secondary.open',
    )
  ) {
    return true;
  }
  return target instanceof HTMLInputElement && target.dataset.escClears === 'true' && target.value !== '';
}
