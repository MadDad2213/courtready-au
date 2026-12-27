import { describe, expect, it } from 'vitest';
import { lawEntries } from '../lawReference';
import { AU_HELPLINES, GLOSSARY_TERMS } from '../PrepModeTab';

describe('lawReference AustLII URLs', () => {
  it('no QLD entry uses austlii.edu.au', () => {
    const qld = lawEntries.filter((entry) => entry.jurisdiction === 'QLD');
    qld.forEach((entry) => {
      expect(entry.officialUrl).not.toContain('austlii.edu.au');
    });
  });

  it('all non-QLD entries use austlii.edu.au', () => {
    const nonQld = lawEntries.filter((entry) => entry.jurisdiction !== 'QLD');
    nonQld.forEach((entry) => {
      expect(entry.officialUrl).toMatch(/^https:\/\/www\.austlii\.edu\.au\//);
    });
  });

  it('section-specific entries have officialLabel with section number', () => {
    const sectionEntries = lawEntries.filter((entry) =>
      entry.officialLabel?.includes('s '),
    );
    sectionEntries.forEach((entry) => {
      expect(entry.officialLabel).toMatch(/View s \w+ on AustLII/);
    });
  });

  it('whole-act entries have generic label', () => {
    const wholeAct = lawEntries.filter(
      (entry) => entry.officialLabel && !entry.officialLabel.includes('s '),
    );
    wholeAct.forEach((entry) => {
      expect(entry.officialLabel).toBe('View on AustLII');
    });
  });
});

describe('PrepModeTab glossary and helplines', () => {
  it('keeps the requested glossary term order', () => {
    expect(GLOSSARY_TERMS.map((entry) => entry.term)).toEqual([
      'Interlocutory / Interim',
      'Jurat',
      'Ex parte',
      'Conduct money',
      'ICL',
      'Harman undertaking',
    ]);
  });

  it('renders tel: links for the 3 numbers', () => {
    expect(AU_HELPLINES.map((entry) => entry.href)).toEqual([
      'tel:1800050321',
      'tel:1800737732',
      'tel:131114',
      '/support',
    ]);
  });

  it('Legal Aid Commissions links to /support, not tel:', () => {
    const legalAid = AU_HELPLINES.find(
      (entry) => entry.phone === 'Legal Aid Commissions',
    );
    expect(legalAid?.href).toBe('/support');
  });
});
