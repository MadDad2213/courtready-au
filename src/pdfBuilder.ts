import JSZip from 'jszip';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRef,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';
import { convertFileToPdfBytes, isConvertibleFormat } from './converters';
import { computeSha256, detectRestrictedFilename } from './safety';
import type { ExhibitItem, ExhibitKind, MatterConfig } from './types';
import { localIsoDate } from './auDate';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

export interface InspectedFile {
  kind: ExhibitKind;
  pageCount: number;
  data: ArrayBuffer;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  restrictedReason: string | null;
}

export interface BundleExportResult {
  files: Array<{ name: string; bytes: Uint8Array }>;
  warnings: string[];
}

export async function inspectFile(file: File): Promise<InspectedFile> {
  const lower = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
  const isPng = file.type === 'image/png' || lower.endsWith('.png');
  const isJpg =
    file.type === 'image/jpeg' || lower.endsWith('.jpg') || lower.endsWith('.jpeg');
  const isConvertible = isConvertibleFormat(file.name);

  if (!isPdf && !isPng && !isJpg && !isConvertible) {
    throw new Error(
      `Unsupported file type: "${file.name}". Use PDF, PNG, JPG, WEBP, TXT, MD, CSV, or EML.`,
    );
  }

  let effectiveName = file.name;
  let data: ArrayBuffer;
  let effectiveMime = file.type;
  let treatAsPdf = isPdf;

  if (isConvertible) {
    const converted = await convertFileToPdfBytes(file);
    effectiveName = converted.pdfFileName;
    data = converted.pdfBytes.slice().buffer;
    effectiveMime = 'application/pdf';
    treatAsPdf = true;
  } else {
    data = await file.arrayBuffer();
  }

  const sha256 = await computeSha256(data);
  const restrictedReason = detectRestrictedFilename(file.name);

  if (treatAsPdf) {
    try {
      const pdf = await PDFDocument.load(data, { ignoreEncryption: false });
      const pageCount = pdf.getPageCount();
      if (pageCount < 1) {
        throw new Error(`"${effectiveName}" has 0 pages.`);
      }
      return {
        kind: 'pdf',
        pageCount,
        data,
        fileName: effectiveName,
        mimeType: effectiveMime || 'application/pdf',
        sizeBytes: data.byteLength,
        sha256,
        restrictedReason,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('encrypt')) {
        throw new Error(`"${file.name}" is password-protected/encrypted. Decrypt it first.`);
      }
      throw new Error(`Could not read PDF "${file.name}": ${msg}`);
    }
  }

  return {
    kind: 'image',
    pageCount: 1,
    data,
    fileName: file.name,
    mimeType: isPng ? 'image/png' : 'image/jpeg',
    sizeBytes: file.size,
    sha256,
    restrictedReason,
  };
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function normalizeAngle(angle: number): 0 | 90 | 180 | 270 {
  const mod = ((angle % 360) + 360) % 360;
  if (mod === 90 || mod === 180 || mod === 270) return mod;
  return 0;
}

function getPageBox(page: PDFPage): { x: number; y: number; width: number; height: number } {
  const crop = page.getCropBox();
  if (crop && crop.width > 0 && crop.height > 0) {
    return crop;
  }
  return page.getMediaBox();
}

function toPdfCoords(
  vx: number,
  vy: number,
  box: { x: number; y: number; width: number; height: number },
  rot: 0 | 90 | 180 | 270,
): { x: number; y: number } {
  if (rot === 90) return { x: box.x + box.width - vy, y: box.y + vx };
  if (rot === 180) return { x: box.x + box.width - vx, y: box.y + box.height - vy };
  if (rot === 270) return { x: box.x + vy, y: box.y + box.height - vx };
  return { x: box.x + vx, y: box.y + vy };
}

function drawVisualBoxWithText(
  page: PDFPage,
  vx: number,
  vy: number,
  boxW: number,
  boxH: number,
  text: string,
  font: PDFFont,
  fontSize: number,
  textColor: ReturnType<typeof rgb>,
  padX: number,
  borderColor?: ReturnType<typeof rgb>,
): void {
  const box = getPageBox(page);
  const rot = normalizeAngle(page.getRotation().angle);
  const origin = toPdfCoords(vx, vy, box, rot);

  page.drawRectangle({
    x: origin.x,
    y: origin.y,
    width: boxW,
    height: boxH,
    rotate: degrees(rot),
    color: rgb(1, 1, 1),
    borderColor,
    borderWidth: borderColor ? 0.75 : 0,
    opacity: 0.92,
  });

  const textOrigin = toPdfCoords(
    vx + padX,
    vy + (boxH - fontSize) / 2 + 1.5,
    box,
    rot,
  );
  page.drawText(text, {
    x: textOrigin.x,
    y: textOrigin.y,
    size: fontSize,
    font,
    color: textColor,
    rotate: degrees(rot),
  });
}

function stampPage(
  page: PDFPage,
  font: PDFFont,
  boldFont: PDFFont,
  exhibitCode: string,
  pageNumber: number,
  totalPages: number,
  matter: MatterConfig,
): void {
  const box = getPageBox(page);
  const rot = normalizeAngle(page.getRotation().angle);
  const visW = rot === 90 || rot === 270 ? box.height : box.width;
  const visH = rot === 90 || rot === 270 ? box.width : box.height;

  const margin = Math.max(8, Math.min(72, matter.stampMargin || 24));
  const fontSize = Math.max(7, Math.min(14, matter.stampFontSize || 9));

  const label = `Annexure ${exhibitCode}`;
  const labelW = boldFont.widthOfTextAtSize(label, fontSize);
  const padX = 8;
  const boxW = Math.min(labelW + padX * 2, visW - margin * 2);
  const boxH = fontSize + 9;
  const boxVx = Math.max(margin, visW - boxW - margin);
  const boxVy =
    matter.stampPosition === 'bottom-right'
      ? margin + boxH + 4
      : Math.max(margin, visH - boxH - margin);

  drawVisualBoxWithText(
    page,
    boxVx,
    boxVy,
    boxW,
    boxH,
    label,
    boldFont,
    fontSize,
    rgb(0.1, 0.2, 0.38),
    padX,
    rgb(0.15, 0.25, 0.45),
  );

  const footer = `Page ${pageNumber} of ${totalPages}`;
  const footerSize = Math.max(7, fontSize - 0.5);
  const footerW = font.widthOfTextAtSize(footer, footerSize);
  const fBoxW = footerW + 12;
  const fBoxH = footerSize + 6;
  const fVx = Math.max(margin, visW - fBoxW - margin);
  const fVy = margin * 0.55;

  drawVisualBoxWithText(
    page,
    fVx,
    fVy,
    fBoxW,
    fBoxH,
    footer,
    font,
    footerSize,
    rgb(0.25, 0.28, 0.33),
    6,
  );
}

interface BookmarkEntry {
  title: string;
  page: PDFPage;
}

function addOutlinesToDoc(doc: PDFDocument, entries: BookmarkEntry[]): void {
  if (entries.length === 0) return;
  const ctx = doc.context;
  const outlinesDict = ctx.obj({
    Type: 'Outlines',
    Count: entries.length,
  });
  const outlinesRef = ctx.register(outlinesDict);

  const itemRefs: PDFRef[] = [];
  const itemDicts: PDFDict[] = [];

  for (const entry of entries) {
    const dest = PDFArray.withContext(ctx);
    dest.push(entry.page.ref);
    dest.push(PDFName.of('Fit'));

    const item = ctx.obj({
      Title: PDFString.of(entry.title.slice(0, 120)),
      Parent: outlinesRef,
      Dest: dest,
    });
    itemDicts.push(item);
    itemRefs.push(ctx.register(item));
  }

  for (let i = 0; i < itemDicts.length; i++) {
    if (i > 0) itemDicts[i].set(PDFName.of('Prev'), itemRefs[i - 1]);
    if (i < itemDicts.length - 1) itemDicts[i].set(PDFName.of('Next'), itemRefs[i + 1]);
  }

  outlinesDict.set(PDFName.of('First'), itemRefs[0]);
  outlinesDict.set(PDFName.of('Last'), itemRefs[itemRefs.length - 1]);
  doc.catalog.set(PDFName.of('Outlines'), outlinesRef);
}

function addTocRowLink(
  doc: PDFDocument,
  indexPage: PDFPage,
  targetPage: PDFPage,
  yBottom: number,
  yTop: number,
): void {
  const ctx = doc.context;
  const dest = PDFArray.withContext(ctx);
  dest.push(targetPage.ref);
  dest.push(PDFName.of('Fit'));

  const rect = PDFArray.withContext(ctx);
  rect.push(PDFNumber.of(42));
  rect.push(PDFNumber.of(yBottom));
  rect.push(PDFNumber.of(A4_WIDTH - 42));
  rect.push(PDFNumber.of(yTop));

  const border = PDFArray.withContext(ctx);
  border.push(PDFNumber.of(0));
  border.push(PDFNumber.of(0));
  border.push(PDFNumber.of(0));

  const annot = ctx.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: rect,
    Border: border,
    Dest: dest,
  });
  const annotRef = ctx.register(annot);

  const existing = indexPage.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
  if (existing) {
    existing.push(annotRef);
  } else {
    const arr = PDFArray.withContext(ctx);
    arr.push(annotRef);
    indexPage.node.set(PDFName.of('Annots'), arr);
  }
}

async function appendCoverPage(
  doc: PDFDocument,
  matter: MatterConfig,
  exhibitCount: number,
): Promise<PDFPage> {
  const page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = A4_HEIGHT - 84;
  page.drawText((matter.courtName || 'Federal Circuit and Family Court of Australia').toUpperCase(), {
    x: 54,
    y,
    size: 13,
    font: bold,
    color: rgb(0.08, 0.14, 0.25),
  });
  y -= 26;

  if (matter.fileNumber) {
    page.drawText(`File No: ${matter.fileNumber}`, {
      x: 54,
      y,
      size: 11,
      font: bold,
      color: rgb(0.15, 0.2, 0.28),
    });
    y -= 22;
  }

  page.drawLine({
    start: { x: 54, y },
    end: { x: A4_WIDTH - 54, y },
    thickness: 1.5,
    color: rgb(0.15, 0.25, 0.45),
  });
  y -= 42;

  const titleLines = wrapText(matter.bundleTitle || 'Index of Annexures', bold, 20, A4_WIDTH - 108);
  for (const line of titleLines) {
    page.drawText(line, {
      x: 54,
      y,
      size: 20,
      font: bold,
      color: rgb(0.08, 0.12, 0.2),
    });
    y -= 26;
  }
  y -= 18;

  const rows: Array<[string, string]> = [
    ['Parties', matter.parties || '—'],
    ['Deponent', matter.deponent || '—'],
    ['Bundle Date', matter.bundleDate || localIsoDate()],
    ['Exhibits Included', String(exhibitCount)],
  ];

  for (const [label, value] of rows) {
    page.drawText(`${label}:`, { x: 54, y, size: 10.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
    const valLines = wrapText(value, font, 10.5, A4_WIDTH - 220);
    valLines.forEach((vl, idx) => {
      page.drawText(vl, {
        x: 170,
        y: y - idx * 14,
        size: 10.5,
        font,
        color: rgb(0.1, 0.12, 0.16),
      });
    });
    y -= Math.max(22, valLines.length * 14 + 8);
  }

  return page;
}

async function appendAnnexureCertificate(
  doc: PDFDocument,
  matter: MatterConfig,
  exhibit: ExhibitItem,
): Promise<PDFPage> {
  const page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = A4_HEIGHT - 90;
  page.drawText('ANNEXURE CERTIFICATE', {
    x: 54,
    y,
    size: 14,
    font: bold,
    color: rgb(0.08, 0.14, 0.25),
  });
  y -= 18;

  page.drawLine({
    start: { x: 54, y },
    end: { x: A4_WIDTH - 54, y },
    thickness: 1,
    color: rgb(0.15, 0.25, 0.45),
  });
  y -= 36;

  const statement = `This is the annexure marked "${exhibit.code}" referred to in the affidavit of ${
    matter.deponent || '______________________________'
  }${matter.fileNumber ? ` in proceeding ${matter.fileNumber}` : ''}${
    matter.courtName ? ` (${matter.courtName})` : ''
  }.`;

  for (const line of wrapText(statement, font, 11, A4_WIDTH - 108)) {
    page.drawText(line, { x: 54, y, size: 11, font, color: rgb(0.1, 0.12, 0.16) });
    y -= 18;
  }

  y -= 14;
  const descText = `Document: ${exhibit.description || exhibit.fileName}${
    exhibit.date ? ` (Dated ${exhibit.date})` : ''
  }`;
  for (const line of wrapText(descText, bold, 10, A4_WIDTH - 108)) {
    page.drawText(line, { x: 54, y, size: 10, font: bold, color: rgb(0.2, 0.24, 0.3) });
    y -= 15;
  }

  y -= 48;
  const sigLines = [
    ['Deponent Signature', 'Date'],
    ['Witness (JP / Australian Legal Practitioner)', 'Qualification / Registration No.'],
  ];

  for (const [left, right] of sigLines) {
    page.drawLine({
      start: { x: 54, y },
      end: { x: 295, y },
      thickness: 0.75,
      color: rgb(0.3, 0.35, 0.42),
    });
    page.drawLine({
      start: { x: 335, y },
      end: { x: A4_WIDTH - 54, y },
      thickness: 0.75,
      color: rgb(0.3, 0.35, 0.42),
    });
    page.drawText(left, { x: 54, y: y - 14, size: 9, font, color: rgb(0.3, 0.34, 0.4) });
    page.drawText(right, { x: 335, y: y - 14, size: 9, font, color: rgb(0.3, 0.34, 0.4) });
    y -= 64;
  }

  return page;
}

async function appendExhibitSliceToDoc(
  targetDoc: PDFDocument,
  exhibit: ExhibitItem,
  startPageIdx = 0,
  endPageIdxExclusive?: number,
): Promise<PDFPage[]> {
  if (exhibit.kind === 'pdf') {
    const src = await PDFDocument.load(exhibit.data);
    const total = src.getPageCount();
    const end = Math.min(endPageIdxExclusive ?? total, total);
    const indices: number[] = [];
    for (let i = startPageIdx; i < end; i++) indices.push(i);
    const copied = await targetDoc.copyPages(src, indices);
    for (const p of copied) {
      targetDoc.addPage(p);
    }
    return copied;
  }

  const page = targetDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const isPng =
    exhibit.mimeType === 'image/png' || exhibit.fileName.toLowerCase().endsWith('.png');
  const img = isPng
    ? await targetDoc.embedPng(exhibit.data)
    : await targetDoc.embedJpg(exhibit.data);

  const margin = 36;
  const maxW = A4_WIDTH - margin * 2;
  const maxH = A4_HEIGHT - margin * 2 - 24;
  const scale = Math.min(maxW / img.width, maxH / img.height, 1);
  const drawW = img.width * scale;
  const drawH = img.height * scale;

  page.drawImage(img, {
    x: (A4_WIDTH - drawW) / 2,
    y: (A4_HEIGHT - drawH) / 2 - 6,
    width: drawW,
    height: drawH,
  });

  return [page];
}

interface IndexRowMeta {
  exhibit: ExhibitItem;
  partLabel: string;
  pageRange: string;
}

interface RenderedIndexInfo {
  doc: PDFDocument;
  rowPositions: Array<{ pageIndex: number; yBottom: number; yTop: number }>;
}

async function buildIndexDocument(
  matter: MatterConfig,
  rows: IndexRowMeta[],
  showPartCol: boolean,
): Promise<RenderedIndexInfo> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let pageIndex = 0;
  let page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y = A4_HEIGHT - 54;
  const rowPositions: Array<{ pageIndex: number; yBottom: number; yTop: number }> = [];

  const drawHeader = (cont: boolean) => {
    page.drawText(
      cont
        ? `${matter.bundleTitle || 'Index of Annexures'} (continued)`
        : matter.bundleTitle || 'Index of Annexures',
      {
        x: 42,
        y,
        size: 15,
        font: bold,
        color: rgb(0.08, 0.14, 0.25),
      },
    );
    y -= 20;

    if (!cont) {
      const metaParts = [
        matter.fileNumber ? `File: ${matter.fileNumber}` : null,
        matter.deponent ? `Deponent: ${matter.deponent}` : null,
        `Total Exhibits: ${rows.length}`,
      ].filter(Boolean);
      page.drawText(metaParts.join('   |   '), {
        x: 42,
        y,
        size: 9.5,
        font,
        color: rgb(0.32, 0.36, 0.42),
      });
      y -= 20;
    }

    page.drawLine({
      start: { x: 42, y },
      end: { x: A4_WIDTH - 42, y },
      thickness: 1,
      color: rgb(0.15, 0.25, 0.45),
    });
    y -= 16;

    page.drawText('Code', { x: 44, y, size: 9, font: bold, color: rgb(0.15, 0.2, 0.28) });
    page.drawText('Date', { x: 108, y, size: 9, font: bold, color: rgb(0.15, 0.2, 0.28) });
    page.drawText('Description / Document', {
      x: 178,
      y,
      size: 9,
      font: bold,
      color: rgb(0.15, 0.2, 0.28),
    });
    if (showPartCol) {
      page.drawText('Part', { x: 432, y, size: 9, font: bold, color: rgb(0.15, 0.2, 0.28) });
    }
    page.drawText('Pages', { x: 492, y, size: 9, font: bold, color: rgb(0.15, 0.2, 0.28) });
    y -= 8;

    page.drawLine({
      start: { x: 42, y },
      end: { x: A4_WIDTH - 42, y },
      thickness: 0.5,
      color: rgb(0.75, 0.78, 0.82),
    });
    y -= 14;
  };

  drawHeader(false);

  const descMaxWidth = showPartCol ? 242 : 295;
  for (const row of rows) {
    const descLines = wrapText(row.exhibit.description || row.exhibit.fileName, font, 9, descMaxWidth);
    const rowHeight = Math.max(descLines.length * 12 + 8, 22);

    if (y - rowHeight < 52) {
      page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
      pageIndex += 1;
      y = A4_HEIGHT - 54;
      drawHeader(true);
    }

    const rowTop = y + 10;
    const rowBottom = y - rowHeight + 4;
    rowPositions.push({ pageIndex, yBottom: rowBottom, yTop: rowTop });

    page.drawText(row.exhibit.code || '—', {
      x: 44,
      y,
      size: 9,
      font: bold,
      color: rgb(0.08, 0.14, 0.25),
    });
    page.drawText(row.exhibit.date || '—', {
      x: 108,
      y,
      size: 9,
      font,
      color: rgb(0.22, 0.25, 0.3),
    });

    descLines.forEach((line, idx) => {
      page.drawText(line, {
        x: 178,
        y: y - idx * 12,
        size: 9,
        font,
        color: rgb(0.12, 0.14, 0.18),
      });
    });

    if (showPartCol) {
      page.drawText(row.partLabel, {
        x: 432,
        y,
        size: 9,
        font,
        color: rgb(0.22, 0.25, 0.3),
      });
    }

    page.drawText(row.pageRange, {
      x: 492,
      y,
      size: 9,
      font,
      color: rgb(0.22, 0.25, 0.3),
    });

    y -= rowHeight;
    page.drawLine({
      start: { x: 42, y: y + 4 },
      end: { x: A4_WIDTH - 42, y: y + 4 },
      thickness: 0.35,
      color: rgb(0.88, 0.9, 0.92),
    });
  }

  return { doc, rowPositions };
}

function computeIndexRows(
  exhibits: ExhibitItem[],
  partLabels: string[],
  startPageOffset: number,
  includeCerts: boolean,
): IndexRowMeta[] {
  let cursor = startPageOffset + 1;
  return exhibits.map((ex, i) => {
    const certPages = includeCerts ? 1 : 0;
    const totalExPages = ex.pageCount + certPages;
    const start = cursor;
    const end = cursor + totalExPages - 1;
    cursor = end + 1;
    return {
      exhibit: ex,
      partLabel: partLabels[i] ?? 'Part 1',
      pageRange: start === end ? `p. ${start}` : `pp. ${start}-${end}`,
    };
  });
}

interface ExhibitSlice {
  exhibit: ExhibitItem;
  exhibitIndex: number;
  startPageIdx: number;
  endPageIdxExclusive: number;
  includeCert: boolean;
}

async function renderPartSlices(
  slices: ExhibitSlice[],
  matter: MatterConfig,
  includeCover: boolean,
  totalActiveCount: number,
  startGlobalPage: number,
  totalBundlePages: number,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const partDoc = await PDFDocument.create();
  const bookmarks: BookmarkEntry[] = [];

  if (includeCover) {
    const coverPage = await appendCoverPage(partDoc, matter, totalActiveCount);
    bookmarks.push({ title: matter.bundleTitle || 'Cover Page', page: coverPage });
  }

  const targets: Array<{ page: PDFPage; code: string; pageNum: number }> = [];
  let cursor = startGlobalPage;

  for (const s of slices) {
    let firstTargetPage: PDFPage | null = null;
    if (s.includeCert) {
      const cert = await appendAnnexureCertificate(partDoc, matter, s.exhibit);
      cursor += 1;
      targets.push({ page: cert, code: s.exhibit.code, pageNum: cursor });
      firstTargetPage = cert;
    }
    const pages = await appendExhibitSliceToDoc(
      partDoc,
      s.exhibit,
      s.startPageIdx,
      s.endPageIdxExclusive,
    );
    for (const p of pages) {
      cursor += 1;
      targets.push({ page: p, code: s.exhibit.code, pageNum: cursor });
      if (!firstTargetPage) firstTargetPage = p;
    }
    if (firstTargetPage) {
      const desc = s.exhibit.description || s.exhibit.fileName;
      bookmarks.push({ title: `${s.exhibit.code} - ${desc}`, page: firstTargetPage });
    }
  }

  const font = await partDoc.embedFont(StandardFonts.Helvetica);
  const bold = await partDoc.embedFont(StandardFonts.HelveticaBold);
  for (const t of targets) {
    stampPage(t.page, font, bold, t.code, t.pageNum, totalBundlePages, matter);
  }
  addOutlinesToDoc(partDoc, bookmarks);

  return { bytes: await partDoc.save(), pageCount: partDoc.getPageCount() };
}

async function splitSingleExhibitUnderCap(
  exhibit: ExhibitItem,
  exhibitIndex: number,
  matter: MatterConfig,
  maxBytes: number,
  includeCover: boolean,
  totalActiveCount: number,
): Promise<ExhibitSlice[]> {
  const out: ExhibitSlice[] = [];
  let start = 0;

  while (start < exhibit.pageCount) {
    let low = 1;
    let high = exhibit.pageCount - start;
    let bestCount = 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const testSlice: ExhibitSlice = {
        exhibit,
        exhibitIndex,
        startPageIdx: start,
        endPageIdxExclusive: start + mid,
        includeCert: start === 0 && matter.includeAnnexureCerts,
      };
      const rendered = await renderPartSlices(
        [testSlice],
        matter,
        includeCover && start === 0,
        totalActiveCount,
        0,
        exhibit.pageCount + 10,
      );
      if (rendered.bytes.byteLength <= maxBytes) {
        bestCount = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    out.push({
      exhibit,
      exhibitIndex,
      startPageIdx: start,
      endPageIdxExclusive: start + bestCount,
      includeCert: start === 0 && matter.includeAnnexureCerts,
    });
    start += bestCount;
  }

  return out;
}

export async function buildBundleExport(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
  onProgress?: (percent: number, message: string) => void,
): Promise<BundleExportResult> {
  const active = exhibits.filter((e) => !e.excluded);
  if (active.length === 0) {
    throw new Error('No included exhibits to export.');
  }

  const baseName = (matter.fileNumber || 'CourtReady_Bundle').replace(/[^a-zA-Z0-9_-]/g, '_');
  const warnings: string[] = [];

  if (matter.maxPartMb === 0) {
    onProgress?.(10, 'Calculating index pagination…');
    const prelimRows = computeIndexRows(
      active,
      active.map(() => 'Part 1'),
      0,
      matter.includeAnnexureCerts,
    );
    const draftIndex = await buildIndexDocument(matter, prelimRows, false);
    const frontPages = (matter.includeCoverPage ? 1 : 0) + draftIndex.doc.getPageCount();
    const finalRows = computeIndexRows(
      active,
      active.map(() => 'Part 1'),
      frontPages,
      matter.includeAnnexureCerts,
    );
    const finalIndex = await buildIndexDocument(matter, finalRows, false);

    const merged = await PDFDocument.create();
    const bookmarks: BookmarkEntry[] = [];

    if (matter.includeCoverPage) {
      const cover = await appendCoverPage(merged, matter, active.length);
      bookmarks.push({ title: matter.bundleTitle || 'Cover Page', page: cover });
    }
    const indexPages = await merged.copyPages(
      finalIndex.doc,
      finalIndex.doc.getPageIndices(),
    );
    for (const p of indexPages) merged.addPage(p);
    if (indexPages.length > 0) {
      bookmarks.push({ title: 'Index of Annexures', page: indexPages[0] });
    }

    const stampTargets: Array<{ page: PDFPage; code: string }> = [];
    const exhibitFirstPages: PDFPage[] = [];

    for (let i = 0; i < active.length; i++) {
      const ex = active[i];
      onProgress?.(20 + Math.round(((i + 1) / active.length) * 65), `Merging ${ex.code}…`);
      let firstPageForEx: PDFPage | null = null;
      if (matter.includeAnnexureCerts) {
        const certPage = await appendAnnexureCertificate(merged, matter, ex);
        stampTargets.push({ page: certPage, code: ex.code });
        firstPageForEx = certPage;
      }
      const pages = await appendExhibitSliceToDoc(merged, ex);
      for (const p of pages) {
        stampTargets.push({ page: p, code: ex.code });
        if (!firstPageForEx) firstPageForEx = p;
      }
      if (firstPageForEx) {
        exhibitFirstPages.push(firstPageForEx);
        bookmarks.push({
          title: `${ex.code} - ${ex.description || ex.fileName}`,
          page: firstPageForEx,
        });
      }
    }

    for (let i = 0; i < finalIndex.rowPositions.length; i++) {
      const pos = finalIndex.rowPositions[i];
      const idxPage = indexPages[pos.pageIndex];
      const targetPage = exhibitFirstPages[i];
      if (idxPage && targetPage) {
        addTocRowLink(merged, idxPage, targetPage, pos.yBottom, pos.yTop);
      }
    }

    onProgress?.(90, 'Stamping headers, bookmarks, and page numbers…');
    const font = await merged.embedFont(StandardFonts.Helvetica);
    const bold = await merged.embedFont(StandardFonts.HelveticaBold);
    const totalPages = merged.getPageCount();

    for (let i = 0; i < stampTargets.length; i++) {
      stampPage(
        stampTargets[i].page,
        font,
        bold,
        stampTargets[i].code,
        frontPages + i + 1,
        totalPages,
        matter,
      );
    }

    addOutlinesToDoc(merged, bookmarks);

    onProgress?.(100, 'Done');
    return {
      files: [{ name: `${baseName}_Bundle.pdf`, bytes: await merged.save() }],
      warnings,
    };
  }

  // Exact split-size verification + single-exhibit sub-splitting
  const maxBytes = matter.maxPartMb * 1024 * 1024;
  const allSlices: ExhibitSlice[] = [];

  for (let i = 0; i < active.length; i++) {
    const ex = active[i];
    onProgress?.(10 + Math.round(((i + 1) / active.length) * 30), `Checking ${ex.code} size…`);
    const singleSlice: ExhibitSlice = {
      exhibit: ex,
      exhibitIndex: i,
      startPageIdx: 0,
      endPageIdxExclusive: ex.pageCount,
      includeCert: matter.includeAnnexureCerts,
    };
    const probe = await renderPartSlices(
      [singleSlice],
      matter,
      i === 0 && matter.includeCoverPage,
      active.length,
      0,
      ex.pageCount + 10,
    );

    if (probe.bytes.byteLength <= maxBytes || ex.kind === 'image') {
      allSlices.push(singleSlice);
      if (probe.bytes.byteLength > maxBytes) {
        warnings.push(
          `${ex.code} (${ex.fileName}) is a single image exceeding ${matter.maxPartMb} MB.`,
        );
      }
    } else {
      const subSlices = await splitSingleExhibitUnderCap(
        ex,
        i,
        matter,
        maxBytes,
        i === 0 && matter.includeCoverPage,
        active.length,
      );
      allSlices.push(...subSlices);
      warnings.push(
        `${ex.code} (${ex.fileName}) exceeded ${matter.maxPartMb} MB and was split across ${subSlices.length} parts.`,
      );
    }
  }

  const partGroups: ExhibitSlice[][] = [];
  let cursorSlice = 0;

  while (cursorSlice < allSlices.length) {
    let take = 1;
    while (cursorSlice + take <= allSlices.length) {
      const candidate = allSlices.slice(cursorSlice, cursorSlice + take);
      const rendered = await renderPartSlices(
        candidate,
        matter,
        partGroups.length === 0 && matter.includeCoverPage,
        active.length,
        0,
        9999,
      );
      if (rendered.bytes.byteLength > maxBytes && take > 1) {
        take -= 1;
        break;
      }
      if (rendered.bytes.byteLength > maxBytes && take === 1) {
        break;
      }
      if (cursorSlice + take === allSlices.length) {
        break;
      }
      take += 1;
    }

    partGroups.push(allSlices.slice(cursorSlice, cursorSlice + take));
    cursorSlice += take;
  }

  const exhibitPartNums = active.map(() => new Set<number>());
  partGroups.forEach((group, pIdx) => {
    for (const s of group) exhibitPartNums[s.exhibitIndex].add(pIdx + 1);
  });
  const partLabels = exhibitPartNums.map((set) => {
    const arr = Array.from(set).sort((a, b) => a - b);
    return arr.length > 1 ? `Parts ${arr[0]}-${arr[arr.length - 1]}` : `Part ${arr[0]}`;
  });

  const frontPages = matter.includeCoverPage ? 1 : 0;
  const draftRows = computeIndexRows(active, partLabels, frontPages, matter.includeAnnexureCerts);
  const draftIndex = await buildIndexDocument(matter, draftRows, true);
  const indexPagesCount = draftIndex.doc.getPageCount();
  const finalRows = computeIndexRows(
    active,
    partLabels,
    frontPages + indexPagesCount,
    matter.includeAnnexureCerts,
  );
  const finalIndex = await buildIndexDocument(matter, finalRows, true);

  const totalBundlePages =
    frontPages +
    indexPagesCount +
    active.reduce((s, e) => s + e.pageCount + (matter.includeAnnexureCerts ? 1 : 0), 0);

  const outFiles: Array<{ name: string; bytes: Uint8Array }> = [];
  outFiles.push({ name: '00_Index.pdf', bytes: await finalIndex.doc.save() });

  let globalCursor = frontPages + indexPagesCount;
  for (let pIdx = 0; pIdx < partGroups.length; pIdx++) {
    onProgress?.(45 + Math.round(((pIdx + 1) / partGroups.length) * 50), `Building Part ${pIdx + 1}...`);
    const rendered = await renderPartSlices(
      partGroups[pIdx],
      matter,
      pIdx === 0 && matter.includeCoverPage,
      active.length,
      globalCursor,
      totalBundlePages,
    );
    globalCursor += rendered.pageCount - (pIdx === 0 && matter.includeCoverPage ? 1 : 0);
    outFiles.push({
      name: `${baseName}_Part_${pIdx + 1}.pdf`,
      bytes: rendered.bytes,
    });
  }

  onProgress?.(100, 'Done');
  return { files: outFiles, warnings };
}

export async function buildBundleZip(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
  onProgress?: (percent: number, message: string) => void,
): Promise<{ blob: Blob; warnings: string[] }> {
  const active = exhibits.filter((e) => !e.excluded);
  if (active.length === 0) {
    throw new Error('No included exhibits to export.');
  }

  const zip = new JSZip();
  const warnings: string[] = [];
  onProgress?.(10, 'Generating 00_Index.pdf…');
  const rows = computeIndexRows(
    active,
    active.map(() => 'Part 1'),
    0,
    matter.includeAnnexureCerts,
  );
  const indexDoc = await buildIndexDocument(matter, rows, false);
  zip.file('00_Index.pdf', await indexDoc.doc.save());

  const maxBytes = matter.maxPartMb > 0 ? matter.maxPartMb * 1024 * 1024 : 0;

  for (let i = 0; i < active.length; i++) {
    const ex = active[i];
    onProgress?.(20 + Math.round(((i + 1) / active.length) * 70), `Stamping ${ex.code}…`);

    const safeCode = (ex.code || `EX-${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeName = ex.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
    const prefix = String(i + 1).padStart(2, '0');

    const fullSlice: ExhibitSlice = {
      exhibit: ex,
      exhibitIndex: i,
      startPageIdx: 0,
      endPageIdxExclusive: ex.pageCount,
      includeCert: matter.includeAnnexureCerts,
    };
    const rendered = await renderPartSlices(
      [fullSlice],
      matter,
      false,
      active.length,
      0,
      ex.pageCount + (matter.includeAnnexureCerts ? 1 : 0),
    );

    if (maxBytes > 0 && rendered.bytes.byteLength > maxBytes && ex.kind === 'pdf') {
      const subSlices = await splitSingleExhibitUnderCap(ex, i, matter, maxBytes, false, active.length);
      warnings.push(
        `${ex.code} (${ex.fileName}) exceeded ${matter.maxPartMb} MB and was split into ${subSlices.length} ZIP files.`,
      );
      let pageOffset = 0;
      const totalExPages = ex.pageCount + (matter.includeAnnexureCerts ? 1 : 0);
      for (let sIdx = 0; sIdx < subSlices.length; sIdx++) {
        const sub = await renderPartSlices(
          [subSlices[sIdx]],
          matter,
          false,
          active.length,
          pageOffset,
          totalExPages,
        );
        pageOffset += sub.pageCount;
        zip.file(`${prefix}_${safeCode}_${safeName}_part${sIdx + 1}.pdf`, sub.bytes);
      }
    } else {
      if (maxBytes > 0 && rendered.bytes.byteLength > maxBytes) {
        warnings.push(`${ex.code} (${ex.fileName}) exceeds ${matter.maxPartMb} MB.`);
      }
      zip.file(`${prefix}_${safeCode}_${safeName}.pdf`, rendered.bytes);
    }
  }

  onProgress?.(95, 'Compressing ZIP…');
  const blob = await zip.generateAsync({ type: 'blob' });
  onProgress?.(100, 'Done');
  return { blob, warnings };
}

export async function buildIndexPreviewPdf(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
): Promise<Uint8Array> {
  const active = exhibits.filter((e) => !e.excluded);
  const rows = computeIndexRows(
    active,
    active.map(() => 'Part 1'),
    matter.includeCoverPage ? 1 : 0,
    matter.includeAnnexureCerts,
  );
  const rendered = await buildIndexDocument(matter, rows, false);
  return rendered.doc.save();
}

export async function buildExhibitPreviewPdf(
  matter: MatterConfig,
  exhibit: ExhibitItem,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  if (matter.includeAnnexureCerts) {
    await appendAnnexureCertificate(doc, matter, exhibit);
  }
  let firstPage: PDFPage;
  if (exhibit.kind === 'pdf') {
    const src = await PDFDocument.load(exhibit.data);
    const [copied] = await doc.copyPages(src, [0]);
    doc.addPage(copied);
    firstPage = copied;
  } else {
    const [imgPage] = await appendExhibitSliceToDoc(doc, exhibit);
    firstPage = imgPage;
  }

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  stampPage(firstPage, font, bold, exhibit.code, 1, exhibit.pageCount, matter);
  return doc.save();
}
