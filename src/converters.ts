import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';

const A4_W = 595.28;
const A4_H = 841.89;
const MARGIN = 44;

function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[^\x20-\x7E\n\xA0-\xFF]/g, '?');
}

function wrapLine(line: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (!line.trim()) return [''];
  const words = line.split(' ');
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      cur = candidate;
    } else {
      if (cur) out.push(cur);
      if (font.widthOfTextAtSize(w, size) <= maxWidth) {
        cur = w;
      } else {
        // Break overly long token
        let slice = '';
        for (const ch of w) {
          if (font.widthOfTextAtSize(slice + ch, size) > maxWidth) {
            out.push(slice);
            slice = ch;
          } else {
            slice += ch;
          }
        }
        cur = slice;
      }
    }
  }
  if (cur) out.push(cur);
  return out;
}

async function renderTextLinesToA4Pdf(
  title: string,
  headerLines: string[],
  bodyLines: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const maxWidth = A4_W - MARGIN * 2;
  const wrappedBody: string[] = [];
  for (const raw of bodyLines) {
    const clean = sanitizeWinAnsi(raw);
    wrappedBody.push(...wrapLine(clean, font, 10, maxWidth));
  }

  let page = pdf.addPage([A4_W, A4_H]);
  let y = A4_H - MARGIN;

  page.drawText(sanitizeWinAnsi(title).slice(0, 90), {
    x: MARGIN,
    y,
    size: 13,
    font: bold,
  });
  y -= 18;

  for (const h of headerLines) {
    page.drawText(sanitizeWinAnsi(h).slice(0, 100), {
      x: MARGIN,
      y,
      size: 9,
      font,
      color: rgb(0.35, 0.4, 0.45),
    });
    y -= 13;
  }

  page.drawLine({
    start: { x: MARGIN, y: y - 2 },
    end: { x: A4_W - MARGIN, y: y - 2 },
    thickness: 0.75,
    color: rgb(0.8, 0.82, 0.86),
  });
  y -= 16;

  for (const line of wrappedBody) {
    if (y < MARGIN + 18) {
      page = pdf.addPage([A4_W, A4_H]);
      y = A4_H - MARGIN;
    }
    if (line) {
      page.drawText(line, { x: MARGIN, y, size: 10, font });
    }
    y -= 14;
  }

  return pdf.save();
}

function parseEml(raw: string): { headers: string[]; body: string[] } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const splitIdx = normalized.indexOf('\n\n');
  const headerBlock = splitIdx >= 0 ? normalized.slice(0, splitIdx) : normalized;
  const bodyBlock = splitIdx >= 0 ? normalized.slice(splitIdx + 2) : '';

  const wanted = ['from:', 'to:', 'cc:', 'date:', 'subject:'];
  const headers: string[] = [];
  for (const line of headerBlock.split('\n')) {
    const lower = line.toLowerCase();
    if (wanted.some((w) => lower.startsWith(w))) {
      headers.push(line.trim());
    }
  }
  return {
    headers: headers.length > 0 ? headers : ['Email (.eml) converted locally'],
    body: bodyBlock.split('\n'),
  };
}

async function convertWebpToPngBytes(file: File): Promise<Uint8Array> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode WEBP image "${file.name}".`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable for WEBP conversion.');
    ctx.drawImage(img, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1] ?? '';
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function isConvertibleFormat(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return (
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.csv') ||
    lower.endsWith('.eml') ||
    lower.endsWith('.webp')
  );
}

export async function convertFileToPdfBytes(file: File): Promise<{
  pdfBytes: Uint8Array;
  pdfFileName: string;
}> {
  const lower = file.name.toLowerCase();
  const baseName = file.name.replace(/\.[^.]+$/, '');
  const pdfFileName = `${baseName}.pdf`;

  if (lower.endsWith('.webp')) {
    const pngBytes = await convertWebpToPngBytes(file);
    const pdf = await PDFDocument.create();
    const embedded = await pdf.embedPng(pngBytes);
    const page = pdf.addPage([A4_W, A4_H]);
    const maxW = A4_W - MARGIN * 2;
    const maxH = A4_H - MARGIN * 2;
    const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);
    const w = embedded.width * scale;
    const h = embedded.height * scale;
    page.drawImage(embedded, {
      x: (A4_W - w) / 2,
      y: (A4_H - h) / 2,
      width: w,
      height: h,
    });
    return { pdfBytes: await pdf.save(), pdfFileName };
  }

  const rawText = await file.text();
  if (lower.endsWith('.eml')) {
    const parsed = parseEml(rawText);
    return {
      pdfBytes: await renderTextLinesToA4Pdf(file.name, parsed.headers, parsed.body),
      pdfFileName,
    };
  }

  if (lower.endsWith('.csv')) {
    const lines = rawText.replace(/\r\n/g, '\n').split('\n');
    return {
      pdfBytes: await renderTextLinesToA4Pdf(
        file.name,
        ['CSV Spreadsheet (converted locally to A4 PDF)'],
        lines,
      ),
      pdfFileName,
    };
  }

  // .txt or .md
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  return {
    pdfBytes: await renderTextLinesToA4Pdf(
      file.name,
      [`Source: ${file.name} (converted locally to A4 PDF)`],
      lines,
    ),
    pdfFileName,
  };
}
