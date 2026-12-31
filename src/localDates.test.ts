import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { daysUntil, dueLabel, localIsoDate, localTimestamp } from './auDate';
import { isClosureActive, type SupportEntry } from './data/supportDirectory';

const originalTz = process.env.TZ;

describe('local dates in Adelaide', () => {
  beforeAll(() => {
    process.env.TZ = 'Australia/Adelaide';
  });
  afterAll(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  // 8:00am on 5 March in Adelaide is still 4 March in UTC
  const morning = new Date('2026-03-04T21:30:00Z');

  it('runs in the Adelaide time zone', () => {
    expect(morning.getHours()).toBe(8);
    expect(morning.toISOString().slice(0, 10)).toBe('2026-03-04');
  });

  it('uses the local calendar date and clock', () => {
    expect(localIsoDate(morning)).toBe('2026-03-05');
    expect(localTimestamp(morning)).toBe('2026-03-05 08:00');
  });

  it('counts a deadline due today as today, not tomorrow', () => {
    const today = localIsoDate(morning);
    expect(daysUntil('2026-03-05', today)).toBe(0);
    expect(daysUntil('2026-03-04', today)).toBe(-1);
    expect(daysUntil('2026-03-06', today)).toBe(1);
  });

  it('counts whole days across both daylight saving changes', () => {
    expect(daysUntil('2026-04-08', '2026-04-01')).toBe(7);
    expect(daysUntil('2026-10-08', '2026-10-01')).toBe(7);
  });

  it('ends a service closure on the local date', () => {
    const entry = { closureNotice: 'Closed', closureExpiresAt: '2026-03-04' } as SupportEntry;
    expect(isClosureActive(entry, new Date('2026-03-04T02:00:00Z'))).toBe(true);
    expect(isClosureActive(entry, morning)).toBe(false);
  });
});

describe('dueLabel', () => {
  it('says when a deadline is due in full words', () => {
    expect([-2, -1, 0, 1, 2].map(dueLabel)).toEqual([
      'Overdue by 2 days',
      'Overdue by 1 day',
      'Due today',
      'Due tomorrow',
      'Due in 2 days',
    ]);
  });
});
