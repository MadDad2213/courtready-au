import { LogOut } from 'lucide-react';
import { quickExit } from './site/quickExit';

/** Open dialogs cover the page's own Quick Exit, so touch and narrow layouts repeat it here. */
export function DialogQuickExit() {
  return (
    <button
      type="button"
      className="app-quick-exit-btn dialog-quick-exit"
      onClick={quickExit}
      title="Leave immediately (does not clear browser history)"
    >
      <LogOut size={14} aria-hidden="true" />
      <span>Quick Exit</span>
    </button>
  );
}
