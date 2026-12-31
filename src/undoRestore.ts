import type { ExhibitItem } from './types';

/**
 * Undo restores the snapshot and keeps anything added since it was taken.
 * Restored exhibits keep their codes, because affidavits may already cite them;
 * a later addition is renumbered only when its code clashes.
 */
export function mergeUndoSnapshot(
  previous: ExhibitItem[],
  current: ExhibitItem[],
  codeForIndex: (oneBasedIndex: number) => string,
): ExhibitItem[] {
  const restoredIds = new Set(previous.map((ex) => ex.id));
  const usedCodes = new Set(previous.map((ex) => ex.code));
  const added = current.filter((ex) => !restoredIds.has(ex.id));

  const kept = added.map((ex, idx) => {
    let { code } = ex;
    for (let n = previous.length + idx + 1; usedCodes.has(code); n++) code = codeForIndex(n);
    usedCodes.add(code);
    return { ...ex, code };
  });

  return [...previous, ...kept].map((ex, order) => ({ ...ex, order }));
}
