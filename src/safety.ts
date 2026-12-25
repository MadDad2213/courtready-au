import type { ExhibitItem, NumberingStyle } from './types';

export async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(hashBuffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

const RESTRICTED_RULES: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /child\s*impact\s*report/i, reason: 'Child Impact Report' },
  { pattern: /(?:^|[^0-9])16520048(?:[^0-9]|$)/i, reason: 'Restricted ID (16520048)' },
  { pattern: /(?:^|[^a-z0-9])s?\.?\s*114q(?:[^a-z0-9]|$)/i, reason: 's 114Q restriction' },
  { pattern: /(?:^|[^a-z0-9])s?\.?\s*121(?:[^a-z0-9]|$)/i, reason: 's 121 publication restriction' },
  { pattern: /\brestricted\b/i, reason: 'Marked "restricted"' },
  { pattern: /\bencrypted\b/i, reason: 'Marked "encrypted"' },
  { pattern: /\bsealed\b/i, reason: 'Marked "sealed"' },
];

export function detectRestrictedFilename(fileName: string): string | null {
  for (const rule of RESTRICTED_RULES) {
    if (rule.pattern.test(fileName)) {
      return rule.reason;
    }
  }
  return null;
}

function toAlphaIndex(zeroBased: number): string {
  let n = zeroBased;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode(65 + (n % 26)) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function formatExhibitCode(
  prefix: string,
  oneBasedIndex: number,
  style: NumberingStyle,
): string {
  const cleanPrefix = (prefix || 'EX').trim();
  const suffix =
    style === 'alpha' ? toAlphaIndex(Math.max(0, oneBasedIndex - 1)) : String(oneBasedIndex);
  return cleanPrefix ? `${cleanPrefix}-${suffix}` : suffix;
}

export function findDuplicateHashes(exhibits: ExhibitItem[]): Set<string> {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const ex of exhibits) {
    if (!ex.sha256) continue;
    if (seen.has(ex.sha256)) {
      dupes.add(ex.sha256);
    } else {
      seen.add(ex.sha256);
    }
  }
  return dupes;
}

export function getUnconfirmedRestricted(exhibits: ExhibitItem[]): ExhibitItem[] {
  return exhibits.filter((ex) => !ex.excluded && ex.restrictedReason && !ex.restrictedConfirmed);
}
