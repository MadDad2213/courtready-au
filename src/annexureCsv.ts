export interface AnnexureCsvRow {
  code: string;
  date: string;
  description: string;
  fileName: string;
  excluded: boolean;
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeAnnexuresCsv(rows: AnnexureCsvRow[]): string {
  const header = ['code', 'date', 'description', 'fileName', 'excluded'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [
        escapeCsvCell(r.code),
        escapeCsvCell(r.date),
        escapeCsvCell(r.description),
        escapeCsvCell(r.fileName),
        r.excluded ? 'true' : 'false',
      ].join(','),
    );
  }
  return `${lines.join('\r\n')}\r\n`;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells;
}

export function parseAnnexuresCsv(csvText: string): AnnexureCsvRow[] {
  const rawLines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (rawLines.length < 2) return [];

  const headers = parseCsvLine(rawLines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());
  const codeIdx = idx('code');
  const dateIdx = idx('date');
  const descIdx = idx('description');
  const fileIdx = idx('fileName');
  const exclIdx = idx('excluded');

  const rows: AnnexureCsvRow[] = [];
  for (let i = 1; i < rawLines.length; i += 1) {
    const cells = parseCsvLine(rawLines[i]);
    const fileName = fileIdx >= 0 ? (cells[fileIdx] ?? '').trim() : '';
    const code = codeIdx >= 0 ? (cells[codeIdx] ?? '').trim() : '';
    if (!fileName && !code) continue;
    rows.push({
      code,
      date: dateIdx >= 0 ? (cells[dateIdx] ?? '').trim() : '',
      description: descIdx >= 0 ? (cells[descIdx] ?? '').trim() : '',
      fileName,
      excluded: exclIdx >= 0 ? (cells[exclIdx] ?? '').trim().toLowerCase() === 'true' : false,
    });
  }
  return rows;
}
