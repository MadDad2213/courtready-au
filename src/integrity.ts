import { loadPdfLib } from './heavyModules';
import type { ExhibitItem, MatterConfig } from './types';

export interface ExhibitIntegrityMetadata {
  /** Set when the PDF tool could not be downloaded, so the PDF metadata is unknown. */
  metadataLoadError?: string;
  exhibitId: string;
  code: string;
  fileName: string;
  kind: 'pdf' | 'image';
  sizeBytes: number;
  sha256: string;
  addedAt: string;
  pageCount: number;
  pdfCreator?: string;
  pdfProducer?: string;
  pdfCreationDate?: string;
  imageDimensions?: string;
  harmanProtected: boolean;
  restrictedReason: string | null;
}

export async function inspectExhibitIntegrity(
  exhibit: ExhibitItem,
): Promise<ExhibitIntegrityMetadata> {
  const base: ExhibitIntegrityMetadata = {
    exhibitId: exhibit.id,
    code: exhibit.code,
    fileName: exhibit.fileName,
    kind: exhibit.kind,
    sizeBytes: exhibit.sizeBytes,
    sha256: exhibit.sha256,
    addedAt: new Date(exhibit.addedAt).toISOString().slice(0, 19).replace('T', ' '),
    pageCount: exhibit.pageCount,
    harmanProtected: Boolean(exhibit.harmanProtected),
    restrictedReason: exhibit.restrictedReason,
  };

  if (exhibit.kind === 'pdf') {
    let pdfLib: Awaited<ReturnType<typeof loadPdfLib>>;
    try {
      pdfLib = await loadPdfLib();
    } catch (err) {
      // Not the same as a PDF with no metadata, so say so
      base.metadataLoadError = err instanceof Error ? err.message : 'PDF metadata could not be read.';
      return base;
    }
    try {
      const { PDFDocument } = pdfLib;
      const doc = await PDFDocument.load(exhibit.data, { ignoreEncryption: true });
      base.pdfCreator = doc.getCreator() || undefined;
      base.pdfProducer = doc.getProducer() || undefined;
      const cd = doc.getCreationDate();
      base.pdfCreationDate = cd ? cd.toISOString().slice(0, 19).replace('T', ' ') : undefined;
    } catch {
      // ignore metadata read errors
    }
  } else {
    try {
      const blob = new Blob([exhibit.data], { type: exhibit.mimeType });
      const url = URL.createObjectURL(blob);
      try {
        const dims = await new Promise<string>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(`${img.naturalWidth} × ${img.naturalHeight} px`);
          img.onerror = () => resolve('Unknown');
          img.src = url;
        });
        base.imageDimensions = dims;
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      // ignore
    }
  }

  return base;
}

export async function exportChainOfCustodyPdf(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
): Promise<Uint8Array> {
  const active = exhibits.filter((e) => !e.excluded);
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  const pageW = 841.89; // A4 landscape
  const pageH = 595.28;
  const rowsPerPage = 18;
  const totalPages = Math.max(1, Math.ceil(active.length / rowsPerPage));

  for (let p = 0; p < totalPages; p++) {
    const page = pdf.addPage([pageW, pageH]);
    page.drawText('Evidence Chain of Custody & Integrity Certificate', {
      x: 36,
      y: 556,
      size: 15,
      font: bold,
    });
    page.drawText(
      `Matter: ${matter.fileNumber || '—'} | Bundle: ${matter.bundleTitle || '—'} | Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`,
      { x: 36, y: 538, size: 9, font, color: rgb(0.35, 0.4, 0.45) },
    );
    page.drawText(
      'SHA-256 fingerprints computed locally in-browser at ingestion. Reference tool only — not legal advice.',
      { x: 36, y: 525, size: 8.5, font, color: rgb(0.4, 0.45, 0.5) },
    );

    const xs = [36, 108, 340, 388, 456];
    const headers = ['Code', 'Filename', 'Pages', 'Size', 'SHA-256 Fingerprint'];
    headers.forEach((h, i) => page.drawText(h, { x: xs[i], y: 500, size: 9, font: bold }));
    page.drawLine({
      start: { x: 36, y: 494 },
      end: { x: pageW - 36, y: 494 },
      thickness: 0.75,
      color: rgb(0.75, 0.78, 0.82),
    });

    const slice = active.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    slice.forEach((ex, idx) => {
      const y = 474 - idx * 23;
      page.drawText(ex.code, { x: xs[0], y, size: 8.5, font: bold });
      page.drawText(ex.fileName.slice(0, 40), { x: xs[1], y, size: 8.5, font });
      page.drawText(String(ex.pageCount), { x: xs[2], y, size: 8.5, font });
      page.drawText(`${(ex.sizeBytes / 1024).toFixed(1)} KB`, { x: xs[3], y, size: 8.5, font });
      page.drawText(ex.sha256 || '—', { x: xs[4], y, size: 7.5, font: mono });
    });

    page.drawText(`Page ${p + 1} of ${totalPages}`, {
      x: pageW - 100,
      y: 24,
      size: 8.5,
      font,
      color: rgb(0.4, 0.45, 0.5),
    });
  }

  return pdf.save();
}
