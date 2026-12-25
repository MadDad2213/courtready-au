import { describe, expect, it } from 'vitest';
import { parseAnnexuresCsv, serializeAnnexuresCsv } from './annexureCsv';
import { detectPiiInText, summarizePiiMatches } from './piiDetector';

describe('detectPiiInText', () => {
  it('detects Australian TFN, Medicare, BSB, phone, email, DOB, and custom terms', () => {
    const sample =
      'TFN 123 456 789, Medicare 2123 45678 9, BSB 062-000, mobile 0412 345 678, email test.user@example.com.au, DOB 14/05/1990, child Jamie.';
    const matches = detectPiiInText(sample, ['Jamie']);
    const summary = summarizePiiMatches(matches);

    expect(summary.TFN).toBeGreaterThanOrEqual(1);
    expect(summary.Medicare).toBeGreaterThanOrEqual(1);
    expect(summary.BSB).toBe(1);
    expect(summary.Phone).toBe(1);
    expect(summary.Email).toBe(1);
    expect(summary.DOB).toBe(1);
    expect(summary.Custom).toBe(1);
  });

  it('ignores empty input and short custom terms', () => {
    expect(detectPiiInText('', ['a'])).toEqual([]);
    expect(detectPiiInText('hello world', ['h'])).toEqual([]);
  });
});

describe('annexureCsv', () => {
  it('round-trips quoted descriptions and booleans', () => {
    const rows = [
      {
        code: 'EX-1',
        date: '2026-01-15',
        description: 'Email, "re: school pickup"',
        fileName: 'email_1.pdf',
        excluded: false,
      },
      {
        code: 'EX-2',
        date: '2026-02-01',
        description: 'Receipt',
        fileName: 'receipt.pdf',
        excluded: true,
      },
    ];
    const csv = serializeAnnexuresCsv(rows);
    expect(parseAnnexuresCsv(csv)).toEqual(rows);
  });
});
