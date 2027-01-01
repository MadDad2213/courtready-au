import type { ExhibitItem } from './types';

export const EXAMPLE_FILES = {
  email: 'Sample_Email_School_Pickup.pdf',
  receipt: 'Sample_Receipt_Childcare_Fees.pdf',
  letter: 'Sample_Letter_Mediation_Confirm.pdf',
} as const;

const EXAMPLE_FILE_NAMES = new Set<string>(Object.values(EXAMPLE_FILES));

/** Checked per exhibit, so real files in the same or another matter are never treated as examples. */
export function isExampleExhibit(exhibit: Pick<ExhibitItem, 'fileName'>): boolean {
  return EXAMPLE_FILE_NAMES.has(exhibit.fileName);
}

/** Kept exhibits keep their codes, because affidavits may already cite them. */
export function splitExampleExhibits(exhibits: ExhibitItem[]): {
  examples: ExhibitItem[];
  kept: ExhibitItem[];
} {
  return {
    examples: exhibits.filter(isExampleExhibit),
    kept: exhibits
      .filter((ex) => !isExampleExhibit(ex))
      .map((ex, order) => ({ ...ex, order })),
  };
}
