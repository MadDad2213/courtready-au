import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  FileSearch,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { readLinkedFile, type LinkedFileEntry } from './fileSystem';
import { loadPdfjs } from './heavyModules';
import {
  clearCachedPdfText,
  extractPdfText,
  getExhibitCacheKey,
  getLinkedCacheKey,
  isRestrictedForIndexing,
  runSearchQuery,
  saveCachedPdfText,
  type CachedPdfTextRecord,
  type SearchFilters,
  type SearchResultItem,
} from './searchIndex';
import type { ExhibitItem } from './types';

interface SearchTabProps {
  exhibits: ExhibitItem[];
  linkedFiles: LinkedFileEntry[];
  linkedFolderName: string | null;
  textCache: Map<string, CachedPdfTextRecord>;
  onUpdateTextCache: (next: Map<string, CachedPdfTextRecord>) => void;
  onPreviewExhibit: (exhibit: ExhibitItem) => Promise<void>;
  onPreviewLinkedFile: (entry: LinkedFileEntry) => Promise<void>;
  onJumpToExhibit: (exhibit: ExhibitItem) => void;
  onAddLinkedFileToBundle: (entry: LinkedFileEntry) => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SearchTab({
  exhibits,
  linkedFiles,
  linkedFolderName,
  textCache,
  onUpdateTextCache,
  onPreviewExhibit,
  onPreviewLinkedFile,
  onJumpToExhibit,
  onAddLinkedFileToBundle,
}: SearchTabProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    source: 'all',
    fileType: 'all',
    dateFrom: '',
    dateTo: '',
    restrictedOnly: false,
    duplicatesOnly: false,
  });
  const [indexing, setIndexing] = useState(false);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [indexProgress, setIndexProgress] = useState({ done: 0, total: 0, skipped: 0, failed: 0 });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [addingKey, setAddingKey] = useState<string | null>(null);

  const indexableStats = useMemo(() => {
    let eligible = 0;
    let alreadyIndexed = 0;
    let skippedRestricted = 0;

    for (const ex of exhibits) {
      if (ex.kind !== 'pdf') continue;
      if (isRestrictedForIndexing(ex.fileName, ex.restrictedReason)) {
        skippedRestricted++;
        continue;
      }
      eligible++;
      if (textCache.has(getExhibitCacheKey(ex))) alreadyIndexed++;
    }

    for (const lf of linkedFiles) {
      if (lf.kind !== 'pdf') continue;
      if (isRestrictedForIndexing(lf.fileName)) {
        skippedRestricted++;
        continue;
      }
      eligible++;
      if (textCache.has(getLinkedCacheKey(lf))) alreadyIndexed++;
    }

    return {
      eligible,
      alreadyIndexed,
      pending: Math.max(0, eligible - alreadyIndexed),
      skippedRestricted,
    };
  }, [exhibits, linkedFiles, textCache]);

  const results = useMemo(
    () => runSearchQuery(exhibits, linkedFiles, textCache, filters),
    [exhibits, linkedFiles, textCache, filters],
  );

  const handleIndexPdfText = async () => {
    if (indexing) return;
    setIndexing(true);
    setIndexError(null);

    const nextCache = new Map(textCache);
    const tasks: Array<
      | { kind: 'exhibit'; item: ExhibitItem; key: string }
      | { kind: 'linked'; item: LinkedFileEntry; key: string }
    > = [];
    let skipped = 0;

    for (const ex of exhibits) {
      if (ex.kind !== 'pdf') continue;
      if (isRestrictedForIndexing(ex.fileName, ex.restrictedReason)) {
        skipped++;
        continue;
      }
      const key = getExhibitCacheKey(ex);
      if (!nextCache.has(key)) {
        tasks.push({ kind: 'exhibit', item: ex, key });
      }
    }

    for (const lf of linkedFiles) {
      if (lf.kind !== 'pdf') continue;
      if (isRestrictedForIndexing(lf.fileName)) {
        skipped++;
        continue;
      }
      const key = getLinkedCacheKey(lf);
      if (!nextCache.has(key)) {
        tasks.push({ kind: 'linked', item: lf, key });
      }
    }

    // Loaded before the loop so a failed download is never counted as an unreadable PDF
    try {
      await loadPdfjs();
    } catch (err) {
      setIndexError(err instanceof Error ? err.message : 'PDF text could not be indexed.');
      setIndexing(false);
      return;
    }

    let done = 0;
    let failed = 0;
    setIndexProgress({ done: 0, total: tasks.length, skipped, failed: 0 });

    for (const task of tasks) {
      try {
        const buffer =
          task.kind === 'exhibit'
            ? task.item.data
            : await (await readLinkedFile(task.item)).arrayBuffer();
        const extracted = await extractPdfText(buffer);
        const rec: CachedPdfTextRecord = {
          key: task.key,
          fileName: task.item.fileName,
          text: extracted.text,
          pageCount: extracted.pageCount,
          indexedAt: Date.now(),
        };
        await saveCachedPdfText(rec);
        nextCache.set(task.key, rec);
      } catch {
        failed++;
      }
      done++;
      setIndexProgress({ done, total: tasks.length, skipped, failed });
    }

    onUpdateTextCache(nextCache);
    setIndexing(false);
  };

  const handleClearCache = async () => {
    await clearCachedPdfText();
    onUpdateTextCache(new Map());
  };

  const handleCopyCitation = async (item: SearchResultItem) => {
    const citation = item.code ? `${item.code} — ${item.fileName}` : item.fileName;
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1600);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  const handleAddToBundle = async (entry: LinkedFileEntry) => {
    setAddingKey(entry.key);
    try {
      await onAddLinkedFileToBundle(entry);
    } finally {
      setAddingKey(null);
    }
  };

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">File &amp; Evidence Search</h2>
            <p className="panel-subtitle">
              Searches exhibit codes, filenames, descriptions, dates, linked folder files
              {linkedFolderName ? ` (${linkedFolderName})` : ''}, and locally cached PDF text.
            </p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleIndexPdfText()}
              disabled={indexing || indexableStats.pending === 0}
              title="Extracts text from unindexed PDFs locally in your browser (skips restricted/16520048 files)"
            >
              <FileSearch size={14} />
              {indexing
                ? `Indexing ${indexProgress.done}/${indexProgress.total}…`
                : indexableStats.pending > 0
                  ? `Index PDF Text (${indexableStats.pending})`
                  : 'All Eligible PDFs Indexed'}
            </button>
            {textCache.size > 0 && (
              <button
                type="button"
                className="btn"
                onClick={() => void handleClearCache()}
                disabled={indexing}
                title="Clear cached PDF text index"
              >
                <Trash2 size={14} /> Clear Index ({textCache.size})
              </button>
            )}
          </div>
        </header>

        {indexError && (
          <div className="banner banner-error" role="alert">
            <span>PDFs not indexed. {indexError}</span>
            <button type="button" className="btn" onClick={() => void handleIndexPdfText()}>
              Try Again
            </button>
          </div>
        )}

        {indexing && indexProgress.total > 0 && (
          <div className="progress-wrap" role="status">
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${Math.round((indexProgress.done / indexProgress.total) * 100)}%`,
                }}
              />
            </div>
            <span className="progress-label">
              Indexing locally: {indexProgress.done}/{indexProgress.total} PDFs
              {indexProgress.skipped > 0 ? ` · ${indexProgress.skipped} restricted skipped` : ''}
              {indexProgress.failed > 0 ? ` · ${indexProgress.failed} encrypted/unreadable` : ''}
            </span>
          </div>
        )}

        {!indexing && indexableStats.skippedRestricted > 0 && (
          <div className="info-note">
            <AlertTriangle size={14} />
            <span>
              {indexableStats.skippedRestricted} restricted or <code>16520048</code> PDF(s) are
              excluded from full-text indexing by default for privacy and safety.
            </span>
          </div>
        )}

        <div className="search-controls-grid">
          <div className="search-box search-box-wide">
            <Search size={15} />
            <input
              className="input search-input"
              placeholder="Search keywords, exhibit codes (e.g. EX-1), dates, filenames, or PDF text…"
              aria-label="Search all files"
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            />
          </div>

          <label className="inline-control">
            Source:
            <select
              className="select select-compact"
              value={filters.source}
              onChange={(e) =>
                setFilters((f) => ({ ...f, source: e.target.value as SearchFilters['source'] }))
              }
            >
              <option value="all">All Sources</option>
              <option value="bundle">Bundle Only ({exhibits.length})</option>
              <option value="linked">Linked Folder ({linkedFiles.length})</option>
            </select>
          </label>

          <label className="inline-control">
            Type:
            <select
              className="select select-compact"
              value={filters.fileType}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  fileType: e.target.value as SearchFilters['fileType'],
                }))
              }
            >
              <option value="all">All Types</option>
              <option value="pdf">PDF</option>
              <option value="image">Image</option>
            </select>
          </label>

          <label className="inline-control">
            From:
            <input
              type="date"
              className="input input-date"
              value={filters.dateFrom}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            />
          </label>

          <label className="inline-control">
            To:
            <input
              type="date"
              className="input input-date"
              value={filters.dateTo}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            />
          </label>
        </div>

        <div className="chip-group" style={{ marginTop: 10 }}>
          <button
            type="button"
            className={`chip ${filters.restrictedOnly ? 'active' : ''}`}
            onClick={() => setFilters((f) => ({ ...f, restrictedOnly: !f.restrictedOnly }))}
          >
            Restricted Only
          </button>
          <button
            type="button"
            className={`chip ${filters.duplicatesOnly ? 'active' : ''}`}
            onClick={() => setFilters((f) => ({ ...f, duplicatesOnly: !f.duplicatesOnly }))}
          >
            Duplicates Only
          </button>
          {(filters.query ||
            filters.source !== 'all' ||
            filters.fileType !== 'all' ||
            filters.dateFrom ||
            filters.dateTo ||
            filters.restrictedOnly ||
            filters.duplicatesOnly) && (
            <button
              type="button"
              className="chip"
              onClick={() =>
                setFilters({
                  query: '',
                  source: 'all',
                  fileType: 'all',
                  dateFrom: '',
                  dateTo: '',
                  restrictedOnly: false,
                  duplicatesOnly: false,
                })
              }
            >
              Reset Filters
            </button>
          )}
          <span className="results-count tabular-nums">
            {results.length} {results.length === 1 ? 'match' : 'matches'}
          </span>
        </div>
      </section>

      <section className="panel">
        {results.length === 0 ? (
          <div className="empty-state">
            {exhibits.length === 0 && linkedFiles.length === 0
              ? 'Add exhibits to your bundle or link a local PC folder to search across your files.'
              : 'No files match the current search query and filters.'}
          </div>
        ) : (
          <div className="search-results-list">
            {results.map((item) => (
              <article key={item.id} className="search-result-card">
                <div className="search-result-main">
                  <div className="search-result-title-row">
                    <span className="result-icon">
                      {item.kind === 'pdf' ? <FileText size={16} /> : <ImageIcon size={16} />}
                    </span>
                    {item.code && <span className="badge badge-accent">{item.code}</span>}
                    <strong className="result-filename">{item.fileName}</strong>
                    <span className={`badge ${item.source === 'bundle' ? 'badge-ok' : 'badge-neutral'}`}>
                      {item.source === 'bundle' ? 'Bundle' : 'Linked Folder'}
                    </span>
                    {item.isTextIndexed && <span className="badge badge-neutral">Text Indexed</span>}
                    {item.isDuplicate && <span className="badge badge-warn">Duplicate</span>}
                    {item.restrictedReason && (
                      <span className="badge badge-danger">Restricted: {item.restrictedReason}</span>
                    )}
                  </div>

                  <div className="search-result-meta tabular-nums">
                    <span>{item.kind.toUpperCase()}</span>
                    <span>{formatBytes(item.sizeBytes)}</span>
                    {item.pageCount ? <span>{item.pageCount} pp</span> : null}
                    {item.date ? <span>Date: {item.date}</span> : null}
                    {item.relativePath ? (
                      <span className="mono-path">
                        <FolderOpen size={12} /> {item.relativePath}
                      </span>
                    ) : null}
                  </div>

                  {item.description && <p className="search-result-desc">{item.description}</p>}

                  {item.snippets.length > 0 && (
                    <div className="snippet-list">
                      {item.snippets.map((sn, i) => (
                        <div key={`${item.id}-sn-${i}`} className="snippet-row">
                          <span className="snippet-field">{sn.field}:</span>{' '}
                          <span className="snippet-text">
                            {sn.before}
                            <mark>{sn.match}</mark>
                            {sn.after}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="search-result-actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      if (item.exhibit) void onPreviewExhibit(item.exhibit);
                      else if (item.linkedFile) void onPreviewLinkedFile(item.linkedFile);
                    }}
                  >
                    <Eye size={13} /> Preview
                  </button>

                  {item.exhibit && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onJumpToExhibit(item.exhibit!)}
                    >
                      <ArrowUpRight size={13} /> Jump to Exhibit
                    </button>
                  )}

                  {item.linkedFile && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={addingKey === item.linkedFile.key}
                      onClick={() => void handleAddToBundle(item.linkedFile!)}
                    >
                      <PlusCircle size={13} />{' '}
                      {addingKey === item.linkedFile.key ? 'Adding…' : 'Add to Bundle'}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn"
                    onClick={() => void handleCopyCitation(item)}
                  >
                    {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === item.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
