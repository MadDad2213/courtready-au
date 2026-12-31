import type { ExhibitItem } from './types';

/**
 * Undo restores removed exhibits, and keeps anything added or edited since the snapshot.
 * Restored exhibits keep their codes, because affidavits may already cite them;
 * a later addition is renumbered only when its code clashes.
 */
export function mergeUndoSnapshot(
  previous: ExhibitItem[],
  current: ExhibitItem[],
  codeForIndex: (oneBasedIndex: number) => string,
): ExhibitItem[] {
  const restoredIds = new Set(previous.map((ex) => ex.id));
  const currentById = new Map(current.map((ex) => [ex.id, ex]));
  const usedCodes = new Set(previous.map((ex) => ex.code));
  const added = current.filter((ex) => !restoredIds.has(ex.id));

  // Codes come from the snapshot so they stay unique once the removed exhibits are back
  const restored = previous.map((ex) => {
    const survivor = currentById.get(ex.id);
    return survivor ? { ...survivor, code: ex.code } : ex;
  });

  const kept = added.map((ex, idx) => {
    let { code } = ex;
    for (let n = previous.length + idx + 1; usedCodes.has(code); n++) code = codeForIndex(n);
    usedCodes.add(code);
    return { ...ex, code };
  });

  return [...restored, ...kept].map((ex, order) => ({ ...ex, order }));
}
