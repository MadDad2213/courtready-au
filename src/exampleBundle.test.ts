import { describe, expect, it } from 'vitest';
import { EXAMPLE_FILES, isExampleExhibit, splitExampleExhibits } from './exampleBundle';
import { hasForbiddenPortalChars } from './portalChecks';
import type { ExhibitItem } from './types';

const exhibit = (fileName: string, code: string, order: number) =>
  ({ id: code, fileName, code, order }) as ExhibitItem;

describe('splitExampleExhibits', () => {
  it('removes only the example files and keeps the codes of real ones', () => {
    const { examples, kept } = splitExampleExhibits([
      exhibit(EXAMPLE_FILES.email, 'EX-1', 0),
      exhibit('bank-statement.pdf', 'EX-2', 1),
      exhibit(EXAMPLE_FILES.receipt, 'EX-3', 2),
      exhibit(EXAMPLE_FILES.letter, 'EX-4', 3),
      exhibit('school-report.pdf', 'EX-5', 4),
    ]);
    expect(examples.map((ex) => ex.code)).toEqual(['EX-1', 'EX-3', 'EX-4']);
    expect(kept.map((ex) => [ex.fileName, ex.code, ex.order])).toEqual([
      ['bank-statement.pdf', 'EX-2', 0],
      ['school-report.pdf', 'EX-5', 1],
    ]);
  });

  it('finds no examples in a matter with only real files', () => {
    const real = [exhibit('Sample_letter_from_school.pdf', 'EX-1', 0)];
    expect(splitExampleExhibits(real)).toEqual({ examples: [], kept: real });
  });

  it('uses file names that the filename clean-up leaves alone', () => {
    for (const fileName of Object.values(EXAMPLE_FILES)) {
      expect(isExampleExhibit({ fileName })).toBe(true);
      expect(hasForbiddenPortalChars(fileName)).toBe(false);
    }
  });
});
