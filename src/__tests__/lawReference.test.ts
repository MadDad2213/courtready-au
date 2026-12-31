import { describe, expect, it } from 'vitest';
import { lawEntries } from '../lawReference';
import { GLOSSARY_TERMS, HARMAN_TIP } from '../glossary';
import { AU_HELPLINES } from '../PrepModeTab';

describe('lawReference AustLII URLs', () => {
  it('no QLD entry uses austlii.edu.au', () => {
    const qld = lawEntries.filter((entry) => entry.jurisdiction === 'QLD');
    qld.forEach((entry) => {
      expect(entry.officialUrl).not.toContain('austlii.edu.au');
    });
  });

  it('all non-QLD legislation entries use austlii.edu.au', () => {
    // Practice directions are published by the court, not AustLII
    const nonQld = lawEntries.filter(
      (entry) => entry.jurisdiction !== 'QLD' && !entry.citation.includes('Practice Direction'),
    );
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
      (entry) =>
        entry.officialLabel &&
        !entry.officialLabel.includes('s ') &&
        !entry.citation.includes('Practice Direction'),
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

  it('explains terms the way the court rules do', () => {
    const tip = (term: string) => GLOSSARY_TERMS.find((entry) => entry.term === term)?.tip ?? '';
    expect(tip('Harman undertaking')).toBe(HARMAN_TIP);
    expect(HARMAN_TIP).toMatch(/only be used for that case/);
    expect(HARMAN_TIP).toContain('6.04');
    expect(tip('Conduct money')).toMatch(/travel/);
    expect(tip('Conduct money')).not.toMatch(/paid to the court|serving/i);
    expect(tip('Jurat')).toMatch(/end of an affidavit/);
    expect(tip('ICL')).toContain('Independent Children’s Lawyer');
  });

  it('labels 1800 050 321 as the Family Relationship Advice Line', () => {
    expect(AU_HELPLINES.find((entry) => entry.phone === '1800 050 321')?.label).toBe(
      'Family Relationship Advice Line',
    );
  });

  it('cites the rules that cover using and inspecting documents', () => {
    const citations = lawEntries.map((entry) => entry.citation);
    expect(citations).toContain('FCFCOA (Family Law) Rules 2021 rr 6.04, 6.36');
    expect(citations).toContain('FCFCOA (Family Law) Rules 2021 rr 6.37, 6.38');
    expect(citations.join(' ')).not.toMatch(/6\.27|6\.28|10\.12/);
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
