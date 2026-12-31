import { useMemo, useRef, useState } from 'react';
import { loadJsZip } from './heavyModules';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileText,
  Upload,
  XCircle,
} from 'lucide-react';
import type { ExhibitItem, MatterConfig } from './types';

interface CrossRefTabProps {
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  onJumpToExhibit?: (exhibit: ExhibitItem) => void;
}

interface ExtractedRef {
  raw: string;
  normalizedCode: string;
  count: number;
}

const REF_REGEX = /\b(?:annexure|exhibit)\s+["'“”]?([a-z]{1,6}[-_\s]?\d+|[a-z]{1,6}-[a-z]+|\d+)["'“”]?/gi;
const PLACEHOLDER_REGEX = /\[(?:date|todo|verify|insert[^\]]*|tbd|xx+)\]/gi;

function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/\s+/g, '-').replace(/_/g, '-').trim();
}

async function extractDocxText(file: File): Promise<string> {
  const JSZip = await loadJsZip();
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) {
    throw new Error('Could not find word/document.xml in .docx file.');
  }
  const xml = await xmlFile.async('string');
  return xml
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function CrossRefTab({ matter, exhibits, onJumpToExhibit }: CrossRefTabProps) {
  const [draftText, setDraftText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const activeExhibits = useMemo(() => exhibits.filter((e) => !e.excluded), [exhibits]);

  const analysis = useMemo(() => {
    const refMap = new Map<string, ExtractedRef>();
    for (const m of draftText.matchAll(REF_REGEX)) {
      const norm = normalizeCode(m[1]);
      const existing = refMap.get(norm);
      if (existing) {
        existing.count++;
      } else {
        refMap.set(norm, { raw: m[0], normalizedCode: norm, count: 1 });
      }
    }
    const refs = Array.from(refMap.values());
    const placeholders = Array.from(draftText.matchAll(PLACEHOLDER_REGEX)).map((m) => m[0]);

    const bundleByNorm = new Map<string, ExhibitItem>();
    for (const ex of activeExhibits) {
      bundleByNorm.set(normalizeCode(ex.code), ex);
    }

    const matched: Array<{ ref: ExtractedRef; exhibit: ExhibitItem }> = [];
    const missingFromBundle: ExtractedRef[] = [];

    for (const r of refs) {
      const ex = bundleByNorm.get(r.normalizedCode);
      if (ex) matched.push({ ref: r, exhibit: ex });
      else missingFromBundle.push(r);
    }

    const referencedNorms = new Set(refs.map((r) => r.normalizedCode));
    const orphanedExhibits = activeExhibits.filter(
      (ex) => !referencedNorms.has(normalizeCode(ex.code)),
    );

    const totalExhibitPages = activeExhibits.reduce(
      (sum, ex) => sum + ex.pageCount + (matter.includeAnnexureCerts ? 1 : 0),
      0,
    );

    let rule508Warning: string | null = null;
    if (matter.filingDivision === 'div2' && (activeExhibits.length > 5 || totalExhibitPages > 10)) {
      rule508Warning = `Division 2 limit exceeded: ${activeExhibits.length}/5 annexures and ${totalExhibitPages}/10 exhibit pages (Rule 5.08).`;
    } else if (
      matter.filingDivision === 'div1' &&
      (activeExhibits.length > 10 || totalExhibitPages > 25)
    ) {
      rule508Warning = `Division 1 limit exceeded: ${activeExhibits.length}/10 annexures and ${totalExhibitPages}/25 exhibit pages (Rule 5.08).`;
    }

    return {
      refs,
      matched,
      missingFromBundle,
      orphanedExhibits,
      placeholders,
      rule508Warning,
    };
  }, [draftText, activeExhibits, matter.filingDivision, matter.includeAnnexureCerts]);

  const handleFileDrop = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.docx')) {
        setDraftText(await extractDocxText(file));
      } else {
        setDraftText(await file.text());
      }
      setFileName(file.name);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to read draft file.');
    }
  };

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Affidavit Cross-Reference Checker</h2>
            <p className="panel-subtitle">
              Paste or load a draft affidavit (.txt, .md, .docx) to verify Annexure/Exhibit
              references against your bundle. Reference tool only — not legal advice.
            </p>
          </div>
          <div className="actions">
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.docx"
              hidden
              onChange={(e) => {
                void handleFileDrop(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> Load Draft (.txt / .md / .docx)
            </button>
            {draftText && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setDraftText('');
                  setFileName(null);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </header>

        {errorMsg && (
          <div className="banner banner-error" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        {fileName && (
          <div className="info-note" style={{ marginBottom: 8 }}>
            <FileText size={14} />
            <span>
              Loaded draft: <strong>{fileName}</strong>
            </span>
          </div>
        )}

        <textarea
          className="input input-mono"
          rows={8}
          aria-label="Draft affidavit text"
          placeholder='Paste draft affidavit text here… e.g. "Annexed hereto and marked EX-1 is a copy of the school report…"'
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
        />
      </section>

      {analysis.rule508Warning && (
        <div className="banner banner-warn" role="alert">
          <span>
            <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {analysis.rule508Warning}
          </span>
        </div>
      )}

      <div className="law-grid">
        <section className="panel">
          <header className="panel-header">
            <h3 className="panel-title">
              Missing From Bundle ({analysis.missingFromBundle.length})
            </h3>
          </header>
          {analysis.missingFromBundle.length === 0 ? (
            <div className="info-note">
              <CheckCircle2 size={14} className="icon-ok" />
              <span>
                {analysis.refs.length > 0
                  ? 'Every referenced annexure/exhibit exists in your active bundle.'
                  : 'No Annexure/Exhibit references detected in text yet.'}
              </span>
            </div>
          ) : (
            <div className="check-list">
              {analysis.missingFromBundle.map((r) => (
                <div key={r.normalizedCode} className="check-row">
                  <div className="check-row-main">
                    <XCircle size={15} className="icon-danger" />
                    <div>
                      <div className="check-label-title">{r.normalizedCode}</div>
                      <div className="check-detail">
                        Found &ldquo;{r.raw}&rdquo; ({r.count}x) in draft, not in active bundle.
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <header className="panel-header">
            <h3 className="panel-title">
              Orphaned / Unreferenced Exhibits ({analysis.orphanedExhibits.length})
            </h3>
          </header>
          {analysis.orphanedExhibits.length === 0 ? (
            <div className="info-note">
              <CheckCircle2 size={14} className="icon-ok" />
              <span>All active bundle exhibits are referenced in the draft.</span>
            </div>
          ) : (
            <div className="check-list">
              {analysis.orphanedExhibits.map((ex) => (
                <div key={ex.id} className="check-row">
                  <div className="check-row-main">
                    <AlertTriangle size={15} className="icon-warn" />
                    <div>
                      <div className="check-label-title">
                        {ex.code} — {ex.fileName}
                      </div>
                      <div className="check-detail">Included in bundle, not cited in draft.</div>
                    </div>
                  </div>
                  {onJumpToExhibit && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onJumpToExhibit(ex)}
                    >
                      View
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <header className="panel-header">
          <h3 className="panel-title">
            Matched References ({analysis.matched.length}) &amp; Leftover Placeholders (
            {analysis.placeholders.length})
          </h3>
        </header>
        {analysis.placeholders.length > 0 && (
          <div className="banner banner-warn" style={{ marginBottom: 10 }}>
            <span>
              <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Unfilled placeholders detected:{' '}
              <strong>{Array.from(new Set(analysis.placeholders)).join(', ')}</strong>
            </span>
          </div>
        )}
        {analysis.matched.length > 0 ? (
          <div className="check-list">
            {analysis.matched.map(({ ref, exhibit }) => (
              <div key={exhibit.id} className="check-row">
                <div className="check-row-main">
                  <FileCheck2 size={15} className="icon-ok" />
                  <div>
                    <div className="check-label-title">
                      {exhibit.code} — {exhibit.fileName}
                    </div>
                    <div className="check-detail">
                      Cited {ref.count}x as &ldquo;{ref.raw}&rdquo; · {exhibit.pageCount} pg(s)
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{ padding: '12px' }}>
            Paste or load an affidavit above to see matched exhibit cross-references.
          </div>
        )}
      </section>
    </div>
  );
}
