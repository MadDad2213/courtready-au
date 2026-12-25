export type PiiKind = 'TFN' | 'Medicare' | 'BSB' | 'Phone' | 'Email' | 'DOB' | 'Custom';

export interface PiiMatch {
  kind: PiiKind;
  value: string;
  start: number;
  end: number;
}

const PATTERNS: Array<{ kind: PiiKind; re: RegExp }> = [
  // Tax File Number: 9 digits (optionally spaced as 123 456 789)
  { kind: 'TFN', re: /\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b/g },
  // Medicare number: 10 digits (4 5 1 spacing)
  { kind: 'Medicare', re: /\b[2-6]\d{3}[\s-]?\d{5}[\s-]?\d\b/g },
  // Australian BSB: 6 digits as XXX-XXX
  { kind: 'BSB', re: /\b\d{3}-\d{3}\b/g },
  // Australian mobile/landline numbers
  { kind: 'Phone', re: /(?:\+61[\s-]?|0)(?:4\d{2}[\s-]?\d{3}[\s-]?\d{3}|[2378][\s-]?\d{4}[\s-]?\d{4})\b/g },
  // Email addresses
  { kind: 'Email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  // Dates in DD/MM/YYYY or DD-MM-YYYY (useful for DOB checks)
  { kind: 'DOB', re: /\b(?:0?[1-9]|[12]\d|3[01])[/-](?:0?[1-9]|1[0-2])[/-](?:19|20)\d{2}\b/g },
];

export function detectPiiInText(text: string, customTerms: string[] = []): PiiMatch[] {
  const matches: PiiMatch[] = [];
  if (!text) return matches;

  for (const { kind, re } of PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      matches.push({ kind, value: m[0], start: m.index, end: m.index + m[0].length });
    }
  }

  for (const rawTerm of customTerms) {
    const term = rawTerm.trim();
    if (term.length < 2) continue;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      matches.push({ kind: 'Custom', value: m[0], start: m.index, end: m.index + m[0].length });
    }
  }

  // Deduplicate overlapping identical spans
  const seen = new Set<string>();
  return matches.filter((m) => {
    const key = `${m.kind}:${m.start}:${m.end}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function summarizePiiMatches(matches: PiiMatch[]): Record<PiiKind, number> {
  const summary: Record<PiiKind, number> = {
    TFN: 0,
    Medicare: 0,
    BSB: 0,
    Phone: 0,
    Email: 0,
    DOB: 0,
    Custom: 0,
  };
  for (const m of matches) {
    summary[m.kind] += 1;
  }
  return summary;
}
