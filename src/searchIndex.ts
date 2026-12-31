import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { LinkedFileEntry } from './fileSystem';
import { detectRestrictedFilename, findDuplicateHashes } from './safety';
import type { ExhibitItem, ExhibitKind } from './types';
import { localIsoDate } from './auDate';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const SEARCH_CACHE_DB = 'courtready-search-cache';
const PDF_TEXT_STORE = 'pdfText';
const MAX_INDEX_PAGES = 400;
const MAX_INDEX_CHARS = 450_000;

export interface CachedPdfTextRecord {
  key: string;
  fileName: string;
  text: string;
  pageCount: number;
  indexedAt: number;
}

export interface TextSnippet {
  field: string;
  before: string;
  match: string;
  after: string;
}

export interface SearchResultItem {
  id: string;
  source: 'bundle' | 'linked';
  kind: ExhibitKind;
  fileName: string;
  relativePath?: string;
  code?: string;
  description?: string;
  date: string;
  sizeBytes: number;
  pageCount?: number;
  restrictedReason: string | null;
  isDuplicate: boolean;
  isTextIndexed: boolean;
  exhibit?: ExhibitItem;
  linkedFile?: LinkedFileEntry;
  snippets: TextSnippet[];
  score: number;
}

export interface SearchFilters {
  query: string;
  source: 'all' | 'bundle' | 'linked';
  fileType: 'all' | 'pdf' | 'image';
  dateFrom: string;
  dateTo: string;
  restrictedOnly: boolean;
  duplicatesOnly: boolean;
}

function openSearchDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SEARCH_CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PDF_TEXT_STORE)) {
        db.createObjectStore(PDF_TEXT_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open search cache DB.'));
  });
}

export async function loadAllCachedPdfText(): Promise<Map<string, CachedPdfTextRecord>> {
  const db = await openSearchDb();
  const records = await new Promise<CachedPdfTextRecord[]>((resolve, reject) => {
    const tx = db.transaction(PDF_TEXT_STORE, 'readonly');
    const req = tx.objectStore(PDF_TEXT_STORE).getAll();
    req.onsuccess = () => resolve((req.result as CachedPdfTextRecord[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error('Failed to read search cache.'));
  });
  db.close();
  return new Map(records.map((r) => [r.key, r]));
}

export async function saveCachedPdfText(record: CachedPdfTextRecord): Promise<void> {
  const db = await openSearchDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PDF_TEXT_STORE, 'readwrite');
    tx.objectStore(PDF_TEXT_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save search cache.'));
  });
  db.close();
}

export async function clearCachedPdfText(): Promise<void> {
  const db = await openSearchDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PDF_TEXT_STORE, 'readwrite');
    tx.objectStore(PDF_TEXT_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear search cache.'));
  });
  db.close();
}

export function getExhibitCacheKey(exhibit: ExhibitItem): string {
  return exhibit.sha256 ? `sha256:${exhibit.sha256}` : `exhibit:${exhibit.id}`;
}

export function getLinkedCacheKey(entry: LinkedFileEntry): string {
  return `linked:${entry.relativePath}:${entry.sizeBytes}:${entry.lastModified}`;
}

export function isRestrictedForIndexing(fileName: string, restrictedReason?: string | null): boolean {
  if (restrictedReason) return true;
  if (/\b16520048\b/i.test(fileName)) return true;
  return detectRestrictedFilename(fileName) !== null;
}

export async function extractPdfText(
  buffer: ArrayBuffer,
): Promise<{ text: string; pageCount: number }> {
  const copy = new Uint8Array(buffer.slice(0));
  const loadingTask = pdfjsLib.getDocument({
    data: copy,
    useSystemFonts: false,
    disableAutoFetch: true,
    verbosity: 0,
  });

  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const limit = Math.min(totalPages, MAX_INDEX_PAGES);
  const chunks: string[] = [];
  let charTotal = 0;

  try {
    for (let i = 1; i <= limit; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageText) {
        const line = `[p.${i}] ${pageText}`;
        chunks.push(line);
        charTotal += line.length;
      }
      if (charTotal >= MAX_INDEX_CHARS) break;
    }
  } finally {
    await loadingTask.destroy();
  }

  return {
    text: chunks.join('\n'),
    pageCount: totalPages,
  };
}

function buildSnippet(field: string, sourceText: string, query: string): TextSnippet | null {
  const lowerText = sourceText.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return null;

  const radius = 54;
  const start = Math.max(0, idx - radius);
  const end = Math.min(sourceText.length, idx + query.length + radius);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < sourceText.length ? '...' : '';

  return {
    field,
    before: prefix + sourceText.slice(start, idx),
    match: sourceText.slice(idx, idx + query.length),
    after: sourceText.slice(idx + query.length, end) + suffix,
  };
}

function toIsoDate(timestamp: number): string {
  if (!timestamp) return '';
  return localIsoDate(new Date(timestamp));
}

export function runSearchQuery(
  exhibits: ExhibitItem[],
  linkedFiles: LinkedFileEntry[],
  textCache: Map<string, CachedPdfTextRecord>,
  filters: SearchFilters,
): SearchResultItem[] {
  const q = filters.query.trim();
  const duplicateHashes = findDuplicateHashes(exhibits);
  const results: SearchResultItem[] = [];

  if (filters.source === 'all' || filters.source === 'bundle') {
    for (const ex of exhibits) {
      if (filters.fileType !== 'all' && ex.kind !== filters.fileType) continue;
      const isDup = Boolean(ex.sha256 && duplicateHashes.has(ex.sha256));
      if (filters.restrictedOnly && !ex.restrictedReason) continue;
      if (filters.duplicatesOnly && !isDup) continue;
      if (filters.dateFrom && (!ex.date || ex.date < filters.dateFrom)) continue;
      if (filters.dateTo && (!ex.date || ex.date > filters.dateTo)) continue;

      const cacheKey = getExhibitCacheKey(ex);
      const cached = textCache.get(cacheKey);
      const snippets: TextSnippet[] = [];
      let score = 0;

      if (!q) {
        score = 1;
      } else {
        const fields: Array<[string, string, number]> = [
          ['Code', ex.code, 10],
          ['Filename', ex.fileName, 8],
          ['Description', ex.description, 7],
          ['Date', ex.date, 5],
          ['Restriction', ex.restrictedReason ?? '', 4],
          ['PDF Text', cached?.text ?? '', 3],
        ];
        for (const [label, value, weight] of fields) {
          if (!value) continue;
          const s = buildSnippet(label, value, q);
          if (s) {
            snippets.push(s);
            score += weight;
          }
        }
        if (score === 0) continue;
      }

      results.push({
        id: `bundle:${ex.id}`,
        source: 'bundle',
        kind: ex.kind,
        fileName: ex.fileName,
        code: ex.code,
        description: ex.description,
        date: ex.date,
        sizeBytes: ex.sizeBytes,
        pageCount: ex.pageCount,
        restrictedReason: ex.restrictedReason,
        isDuplicate: isDup,
        isTextIndexed: Boolean(cached),
        exhibit: ex,
        snippets: snippets.slice(0, 3),
        score,
      });
    }
  }

  if (filters.source === 'all' || filters.source === 'linked') {
    for (const lf of linkedFiles) {
      if (filters.fileType !== 'all' && lf.kind !== filters.fileType) continue;
      const restrictedReason = detectRestrictedFilename(lf.fileName);
      if (filters.restrictedOnly && !restrictedReason) continue;
      if (filters.duplicatesOnly) continue;

      const date = toIsoDate(lf.lastModified);
      if (filters.dateFrom && (!date || date < filters.dateFrom)) continue;
      if (filters.dateTo && (!date || date > filters.dateTo)) continue;

      const cacheKey = getLinkedCacheKey(lf);
      const cached = textCache.get(cacheKey);
      const snippets: TextSnippet[] = [];
      let score = 0;

      if (!q) {
        score = 1;
      } else {
        const fields: Array<[string, string, number]> = [
          ['Filename', lf.fileName, 8],
          ['Path', lf.relativePath, 6],
          ['Modified', date, 4],
          ['PDF Text', cached?.text ?? '', 3],
        ];
        for (const [label, value, weight] of fields) {
          if (!value) continue;
          const s = buildSnippet(label, value, q);
          if (s) {
            snippets.push(s);
            score += weight;
          }
        }
        if (score === 0) continue;
      }

      results.push({
        id: `linked:${lf.relativePath}`,
        source: 'linked',
        kind: lf.kind,
        fileName: lf.fileName,
        relativePath: lf.relativePath,
        date,
        sizeBytes: lf.sizeBytes,
        pageCount: cached?.pageCount,
        restrictedReason,
        isDuplicate: false,
        isTextIndexed: Boolean(cached),
        linkedFile: lf,
        snippets: snippets.slice(0, 3),
        score,
      });
    }
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.fileName.localeCompare(b.fileName);
  });

  return results;
}
