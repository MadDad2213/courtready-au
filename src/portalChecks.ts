import { loadPdfLib } from './heavyModules';
import type { ExhibitItem, MatterConfig, PortalPartRecord } from './types';

export type CheckSeverity = 'pass' | 'warn' | 'fail';

export interface PortalCheckItem {
  id: string;
  label: string;
  severity: CheckSeverity;
  detail: string;
  quickFix?: 'split-30' | 'sanitize-names';
}

export interface PortalCheckReport {
  items: PortalCheckItem[];
  hasFailures: boolean;
  hasWarnings: boolean;
}

const FORBIDDEN_PORTAL_CHARS = /[&']/;
const THIRTY_MB = 30 * 1024 * 1024;

export function hasForbiddenPortalChars(value: string): boolean {
  return FORBIDDEN_PORTAL_CHARS.test(value);
}

export function sanitizePortalFilename(value: string): string {
  return value.replace(/&/g, ' and ').replace(/'/g, '').replace(/\s{2,}/g, ' ').trim();
}

export async function runPortalChecks(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
): Promise<PortalCheckReport> {
  const active = exhibits.filter((e) => !e.excluded);
  const items: PortalCheckItem[] = [];

  // 1. 30 MB per-file / split check
  const totalBytes = active.reduce((s, e) => s + e.sizeBytes, 0);
  const oversizedSingles = active.filter((e) => e.sizeBytes > THIRTY_MB);
  if (active.length === 0) {
    items.push({
      id: 'size-cap',
      label: '30 MB Portal File Cap',
      severity: 'warn',
      detail: 'No active exhibits to validate yet.',
    });
  } else if (matter.maxPartMb === 0 && totalBytes > THIRTY_MB) {
    items.push({
      id: 'size-cap',
      label: '30 MB Portal File Cap',
      severity: 'fail',
      detail: `Estimated bundle is ${(totalBytes / (1024 * 1024)).toFixed(1)} MB with "No limit" selected. Enable <= 30 MB splitting.`,
      quickFix: 'split-30',
    });
  } else if (oversizedSingles.length > 0 && matter.maxPartMb === 0) {
    items.push({
      id: 'size-cap',
      label: '30 MB Portal File Cap',
      severity: 'fail',
      detail: `${oversizedSingles.length} exhibit(s) exceed 30 MB. Enable <= 30 MB splitting.`,
      quickFix: 'split-30',
    });
  } else {
    items.push({
      id: 'size-cap',
      label: '30 MB Portal File Cap',
      severity: 'pass',
      detail:
        matter.maxPartMb > 0
          ? `Smart split enabled at <= ${matter.maxPartMb} MB.`
          : `Estimated total (${(totalBytes / (1024 * 1024)).toFixed(1)} MB) is under 30 MB.`,
    });
  }

  // 2. Forbidden filename chars (& and ')
  const badNames = active.filter((e) => hasForbiddenPortalChars(e.fileName));
  const badFileNum = hasForbiddenPortalChars(matter.fileNumber);
  if (badNames.length > 0 || badFileNum) {
    const parts: string[] = [];
    if (badFileNum) parts.push('File Number');
    if (badNames.length > 0) parts.push(`${badNames.length} exhibit filename(s)`);
    items.push({
      id: 'forbidden-chars',
      label: "Forbidden Portal Characters (& or ')",
      severity: 'fail',
      detail: `${parts.join(' and ')} contain "&" or "'".`,
      quickFix: 'sanitize-names',
    });
  } else {
    items.push({
      id: 'forbidden-chars',
      label: "Forbidden Portal Characters (& or ')",
      severity: 'pass',
      detail: "No \"&\" or \"'\" found in File Number or active filenames.",
    });
  }

  // 3. PDF Portfolio / Embedded Attachments + Encryption / Corruption
  const encryptedFiles: string[] = [];
  const portfolioFiles: string[] = [];
  // Loaded outside the try so a failed download is never reported as an unreadable PDF
  const { PDFDict, PDFDocument, PDFName } = await loadPdfLib();
  for (const ex of active) {
    if (ex.kind !== 'pdf') continue;
    try {
      const doc = await PDFDocument.load(ex.data, { ignoreEncryption: false });
      const hasCollection = Boolean(doc.catalog.lookupMaybe(PDFName.of('Collection'), PDFDict));
      const namesDict = doc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
      const hasEmbedded = Boolean(namesDict?.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict));
      if (hasCollection || hasEmbedded) {
        portfolioFiles.push(ex.fileName);
      }
    } catch {
      encryptedFiles.push(ex.fileName);
    }
  }

  if (encryptedFiles.length > 0) {
    items.push({
      id: 'pdf-integrity',
      label: 'PDF Readability & Encryption',
      severity: 'fail',
      detail: `Encrypted or unreadable PDF(s): ${encryptedFiles.join(', ')}.`,
    });
  } else {
    items.push({
      id: 'pdf-integrity',
      label: 'PDF Readability & Encryption',
      severity: 'pass',
      detail: 'All active PDFs load cleanly without password encryption.',
    });
  }

  if (portfolioFiles.length > 0) {
    items.push({
      id: 'pdf-portfolio',
      label: 'No PDF Portfolios / Embedded Files',
      severity: 'warn',
      detail: `Portfolio/embedded attachments detected in: ${portfolioFiles.join(', ')}. Flatten before filing.`,
    });
  } else {
    items.push({
      id: 'pdf-portfolio',
      label: 'No PDF Portfolios / Embedded Files',
      severity: 'pass',
      detail: 'No PDF Portfolios or embedded attachments detected.',
    });
  }

  // 4. Rule 5.08 Division annexure/page limits
  const totalPages = active.reduce(
    (s, e) => s + e.pageCount + (matter.includeAnnexureCerts ? 1 : 0),
    0,
  );
  if (matter.filingDivision === 'div2') {
    const overAnn = active.length > 5;
    const overPgs = totalPages > 10;
    items.push({
      id: 'division-limit',
      label: 'Rule 5.08 Division 2 Limit (10 pp / 5 annexures)',
      severity: overAnn || overPgs ? 'warn' : 'pass',
      detail:
        overAnn || overPgs
          ? `Active bundle has ${active.length} annexures and ${totalPages} exhibit pages (exceeds Div 2 interlocutory cap of 5 annexures / 10 pp unless leave granted).`
          : `${active.length}/5 annexures and ${totalPages}/10 exhibit pages within Div 2 limit.`,
    });
  } else if (matter.filingDivision === 'div1') {
    const overAnn = active.length > 10;
    const overPgs = totalPages > 25;
    items.push({
      id: 'division-limit',
      label: 'Rule 5.08 Division 1 Limit (25 pp / 10 annexures)',
      severity: overAnn || overPgs ? 'warn' : 'pass',
      detail:
        overAnn || overPgs
          ? `Active bundle has ${active.length} annexures and ${totalPages} exhibit pages (exceeds Div 1 interlocutory cap of 10 annexures / 25 pp unless leave granted).`
          : `${active.length}/10 annexures and ${totalPages}/25 exhibit pages within Div 1 limit.`,
    });
  } else {
    items.push({
      id: 'division-limit',
      label: 'Rule 5.08 Filing Mode',
      severity: 'pass',
      detail: 'Final Hearing / Exemption mode (interlocutory page/annexure caps not enforced).',
    });
  }

  return {
    items,
    hasFailures: items.some((i) => i.severity === 'fail'),
    hasWarnings: items.some((i) => i.severity === 'warn'),
  };
}

export function buildExpectedPortalParts(
  matter: MatterConfig,
  estimatedParts: number,
): PortalPartRecord[] {
  const base = (matter.fileNumber || 'CourtReady_Bundle').replace(/[^a-zA-Z0-9_-]/g, '_');
  const expectedNames =
    matter.maxPartMb === 0
      ? [`${base}_Bundle.pdf`]
      : [
          '00_Index.pdf',
          ...Array.from({ length: Math.max(1, estimatedParts) }, (_, i) => `${base}_Part_${i + 1}.pdf`),
        ];

  const existingMap = new Map(matter.portalParts.map((p) => [p.partName, p]));
  return expectedNames.map(
    (name) =>
      existingMap.get(name) ?? {
        partName: name,
        uploaded: false,
        receiptNumber: '',
        uploadedAt: '',
      },
  );
}

export function buildPortalFilingSummary(
  matter: MatterConfig,
  parts: PortalPartRecord[],
): string {
  const lines = [
    `Court: ${matter.courtName || 'FCFCOA'}`,
    `File No: ${matter.fileNumber || '—'}`,
    `Bundle: ${matter.bundleTitle || 'Index of Annexures'}`,
    `Deponent: ${matter.deponent || '—'}`,
    `Division Mode: ${matter.filingDivision.toUpperCase()}`,
    '',
    'Uploaded Parts:',
    ...parts.map(
      (p) =>
        `- ${p.partName}: ${p.uploaded ? 'UPLOADED' : 'PENDING'}${
          p.receiptNumber ? ` | Receipt: ${p.receiptNumber}` : ''
        }${p.uploadedAt ? ` | ${p.uploadedAt}` : ''}`,
    ),
  ];
  return lines.join('\n');
}
