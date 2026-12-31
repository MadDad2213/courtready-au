import { describe, expect, it } from 'vitest';
import { formatAuDate, formatAuTimestamp } from './auDate';
import type { ExhibitItem } from './types';
import { mergeUndoSnapshot } from './undoRestore';

const exhibit = (id: string, code: string, order = 0) => ({ id, code, order }) as ExhibitItem;
const code = (n: number) => `EX-${n}`;
const summary = (items: ExhibitItem[]) => items.map((ex) => [ex.id, ex.code, ex.order]);

describe('mergeUndoSnapshot', () => {
  it('keeps exhibits added after Clear All and renumbers clashing codes', () => {
    const previous = [exhibit('a', 'EX-1'), exhibit('b', 'EX-2', 1)];
    const current = [exhibit('new1', 'EX-1'), exhibit('new2', 'EX-2', 1)];
    expect(summary(mergeUndoSnapshot(previous, current, code))).toEqual([
      ['a', 'EX-1', 0],
      ['b', 'EX-2', 1],
      ['new1', 'EX-3', 2],
      ['new2', 'EX-4', 3],
    ]);
  });

  it('does not duplicate exhibits that are still present', () => {
    const previous = [exhibit('a', 'EX-1'), exhibit('b', 'EX-2', 1)];
    expect(summary(mergeUndoSnapshot(previous, [exhibit('a', 'EX-1')], code))).toEqual([
      ['a', 'EX-1', 0],
      ['b', 'EX-2', 1],
    ]);
  });

  it('keeps edits made to surviving exhibits after the removal', () => {
    const previous = [
      { ...exhibit('a', 'EX-1'), description: 'Old', date: '' },
      exhibit('b', 'EX-2', 1),
      exhibit('c', 'EX-3', 2),
    ];
    const current = [
      { ...exhibit('a', 'EX-1'), description: 'Edited', date: '2026-02-28' },
      exhibit('c', 'EX-2', 1),
    ];
    const merged = mergeUndoSnapshot(previous, current, code);
    expect(merged[0]).toMatchObject({ code: 'EX-1', description: 'Edited', date: '2026-02-28' });
    expect(summary(merged)).toEqual([
      ['a', 'EX-1', 0],
      ['b', 'EX-2', 1],
      ['c', 'EX-3', 2],
    ]);
  });

  it('keeps custom codes and skips ones already in use', () => {
    const previous = [exhibit('a', 'EX-2'), exhibit('b', 'JS-A', 1)];
    const current = [exhibit('new1', 'EX-2'), exhibit('new2', 'EX-9', 1)];
    expect(mergeUndoSnapshot(previous, current, code).map((ex) => ex.code)).toEqual([
      'EX-2',
      'JS-A',
      'EX-3',
      'EX-9',
    ]);
  });
});

describe('Australian date display', () => {
  it('formats real dates and leaves impossible ones as entered', () => {
    expect(formatAuDate('2026-02-28')).toBe('28/02/2026');
    expect(formatAuDate('2028-02-29')).toBe('29/02/2028');
    expect(formatAuDate('2026-02-30')).toBe('2026-02-30');
    expect(formatAuDate('2026-13-01')).toBe('2026-13-01');
    expect(formatAuDate('last week')).toBe('last week');
  });

  it('keeps the recorded time on upload stamps', () => {
    expect(formatAuTimestamp('2026-05-02 15:30')).toBe('02/05/2026 15:30');
    expect(formatAuTimestamp('2026-05-02T15:30')).toBe('02/05/2026 15:30');
    expect(formatAuTimestamp('2026-05-02T15:30:10.000Z')).toBe('02/05/2026 15:30');
    expect(formatAuTimestamp('2026-05-02')).toBe('02/05/2026');
    expect(formatAuTimestamp('02/05/2026, 3:30 pm')).toBe('02/05/2026, 3:30 pm');
    expect(formatAuTimestamp('')).toBe('');
  });
});
