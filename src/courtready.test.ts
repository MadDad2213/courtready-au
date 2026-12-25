import { describe, expect, it } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  detectRestrictedFilename,
  findDuplicateHashes,
  formatExhibitCode,
  getUnconfirmedRestricted,
} from './safety';
import {
  hasForbiddenPortalChars,
  runPortalChecks,
  sanitizePortalFilename,
} from './portalChecks';
import { buildBundleExport, buildExhibitPreviewPdf } from './pdfBuilder';
import type { ExhibitItem, MatterConfig } from './types';

function makeDummyMatter(overrides: Partial<MatterConfig> = {}): MatterConfig {
  return {
    id: 'test-matter',
    courtName: 'Federal Circuit and Family Court of Australia',
    fileNumber: '(P)SYC1234/2026',
    parties: 'Applicant & Respondent',
    bundleTitle: 'Index of Annexures',
    bundleDate: '2026-12-21',
    deponent: 'Test Deponent',
    exhibitPrefix: 'EX',
    numberingStyle: 'numeric',
    includeCoverPage: false,
    includeAnnexureCerts: false,
    maxPartMb: 0,
    stampPosition: 'top-right',
    stampMargin: 24,
    stampFontSize: 9,
    filingDivision: 'final',
    portalParts: [],
    updatedAt: 0,
    ...overrides,
  };
}

async function makeTestPdfBytes(pageCount = 1, rotateDeg = 0): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const p = doc.addPage([595.28, 841.89]);
    if (rotateDeg !== 0) p.setRotation(degrees(rotateDeg));
  }
  const bytes = await doc.save();
  return bytes.slice().buffer;
}

describe('safety.ts', () => {
  it('formats numeric and alpha exhibit codes', () => {
    expect(formatExhibitCode('EX', 1, 'numeric')).toBe('EX-1');
    expect(formatExhibitCode('JKL', 1, 'alpha')).toBe('JKL-A');
    expect(formatExhibitCode('JKL', 27, 'alpha')).toBe('JKL-AA');
  });

  it('detects restricted filenames including 16520048 and Child Impact Report', () => {
    expect(detectRestrictedFilename('16520048_report.pdf')).toContain('16520048');
    expect(detectRestrictedFilename('Child Impact Report 2026.pdf')).toBe('Child Impact Report');
    expect(detectRestrictedFilename('s114Q_notice.pdf')).toContain('114Q');
    expect(detectRestrictedFilename('school_report.pdf')).toBeNull();
  });

  it('finds duplicate SHA-256 hashes and unconfirmed restricted exhibits', () => {
    const base: ExhibitItem = {
      id: '1',
      matterId: 'm',
      order: 0,
      code: 'EX-1',
      date: '',
      description: 'Doc 1',
      fileName: 'a.pdf',
      mimeType: 'application/pdf',
      kind: 'pdf',
      pageCount: 1,
      sizeBytes: 100,
      sha256: 'abc',
      excluded: false,
      restrictedReason: 'Restricted ID (16520048)',
      restrictedConfirmed: false,
      data: new ArrayBuffer(0),
      addedAt: 0,
    };
    const dup: ExhibitItem = { ...base, id: '2', code: 'EX-2', restrictedReason: null };
    expect(findDuplicateHashes([base, dup]).has('abc')).toBe(true);
    expect(getUnconfirmedRestricted([base, dup])).toHaveLength(1);
  });
});

describe('portalChecks.ts', () => {
  it('detects and sanitizes & and apostrophes', () => {
    expect(hasForbiddenPortalChars("Smith & Jones's Brief.pdf")).toBe(true);
    expect(sanitizePortalFilename("Smith & Jones's Brief.pdf")).toBe('Smith and Joness Brief.pdf');
  });

  it('flags Rule 5.08 Division 2 limits (>5 annexures or >10 pages)', async () => {
    const pdfData = await makeTestPdfBytes(6);
    const ex1: ExhibitItem = {
      id: 'e1',
      matterId: 'm',
      order: 0,
      code: 'EX-1',
      date: '',
      description: 'A',
      fileName: 'a.pdf',
      mimeType: 'application/pdf',
      kind: 'pdf',
      pageCount: 6,
      sizeBytes: pdfData.byteLength,
      sha256: 'h1',
      excluded: false,
      restrictedReason: null,
      restrictedConfirmed: false,
      data: pdfData,
      addedAt: 0,
    };
    const ex2: ExhibitItem = { ...ex1, id: 'e2', code: 'EX-2', sha256: 'h2' };
    const report = await runPortalChecks(makeDummyMatter({ filingDivision: 'div2' }), [ex1, ex2]);
    const divCheck = report.items.find((i) => i.id === 'division-limit');
    expect(divCheck?.severity).toBe('warn');
  });
});

describe('pdfBuilder.ts', () => {
  it('stamps rotated pages cleanly without throwing', async () => {
    const pdfData = await makeTestPdfBytes(1, 90);
    const ex: ExhibitItem = {
      id: 'r1',
      matterId: 'm',
      order: 0,
      code: 'EX-1',
      date: '2026-01-01',
      description: 'Rotated scan',
      fileName: 'rotated.pdf',
      mimeType: 'application/pdf',
      kind: 'pdf',
      pageCount: 1,
      sizeBytes: pdfData.byteLength,
      sha256: 'rot',
      excluded: false,
      restrictedReason: null,
      restrictedConfirmed: false,
      data: pdfData,
      addedAt: 0,
    };
    const previewBytes = await buildExhibitPreviewPdf(makeDummyMatter(), ex);
    expect(previewBytes.byteLength).toBeGreaterThan(200);
  });

  it('builds split parts + 00_Index.pdf when maxPartMb is set', async () => {
    const pdfData = await makeTestPdfBytes(2);
    const ex: ExhibitItem = {
      id: 's1',
      matterId: 'm',
      order: 0,
      code: 'EX-1',
      date: '2026-01-01',
      description: 'Exhibit',
      fileName: 'ex.pdf',
      mimeType: 'application/pdf',
      kind: 'pdf',
      pageCount: 2,
      sizeBytes: pdfData.byteLength,
      sha256: 's1',
      excluded: false,
      restrictedReason: null,
      restrictedConfirmed: false,
      data: pdfData,
      addedAt: 0,
    };
    const res = await buildBundleExport(makeDummyMatter({ maxPartMb: 30 }), [ex]);
    expect(res.files.some((f) => f.name === '00_Index.pdf')).toBe(true);
    expect(res.files.some((f) => f.name.includes('_Part_1.pdf'))).toBe(true);
  });
});
