export type NavTabId =
  | 'bundle'
  | 'search'
  | 'chronology'
  | 'crossref'
  | 'prep'
  | 'ledger'
  | 'reminders'
  | 'law'
  | 'portal'
  | 'troubleshoot'
  | 'about';

export const VALID_NAV_TABS: ReadonlySet<NavTabId> = new Set([
  'bundle',
  'search',
  'chronology',
  'crossref',
  'prep',
  'ledger',
  'reminders',
  'law',
  'portal',
  'troubleshoot',
  'about',
]);
