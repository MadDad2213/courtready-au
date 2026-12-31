import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { Download, Eraser, Move, PlusCircle, ScanSearch, Undo2, X } from 'lucide-react';
import { detectPiiInText, summarizePiiMatches } from './piiDetector';
import type { ExhibitItem } from './types';
import { DialogQuickExit } from './DialogQuickExit';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface RedactionModalProps {
  exhibit: ExhibitItem | null;
  onClose: () => void;
  onSaveRedactedToBundle?: (redactedFile: File) => Promise<void>;
}

const RENDER_SCALE = 2.0; // ~150-200 DPI for crisp flattened output

export function RedactionModal({
  exhibit,
  onClose,
  onSaveRedactedToBundle,
}: RedactionModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseImageRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const previewRectRef = useRef<Rect | null>(null);

  const [pageNo, setPageNo] = useState(1);
  const [moveMode, setMoveMode] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [rectsByPage, setRectsByPage] = useState<Record<number, Rect[]>>({});
  const [renderedPageKey, setRenderedPageKey] = useState('');
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanningPii, setScanningPii] = useState(false);
  const [piiStatus, setPiiStatus] = useState<string | null>(null);
  const [customTerms, setCustomTerms] = useState('');
  const loadingPage = Boolean(exhibit) && renderedPageKey !== `${exhibit?.id ?? ''}:${pageNo}`;

  const redrawCanvas = useCallback(
    (pageIndex: number, activePreview: Rect | null = null) => {
      const target = canvasRef.current;
      const base = baseImageRef.current;
      if (!target || !base) return;
      target.width = base.width;
      target.height = base.height;
      const ctx = target.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(base, 0, 0);

      const pageRects = rectsByPage[pageIndex] ?? [];
      ctx.fillStyle = '#000000';
      for (const r of pageRects) {
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      if (activePreview) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
        ctx.fillRect(activePreview.x, activePreview.y, activePreview.w, activePreview.h);
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 2;
        ctx.strokeRect(activePreview.x, activePreview.y, activePreview.w, activePreview.h);
      }
    },
    [rectsByPage],
  );

  useEffect(() => {
    if (!exhibit) return;
    let active = true;
    const targetKey = `${exhibit.id}:${pageNo}`;

    (async () => {
      try {
        const offscreen = document.createElement('canvas');
        const ctx = offscreen.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable.');

        if (exhibit.kind === 'image') {
          const blob = new Blob([exhibit.data], { type: exhibit.mimeType });
          const url = URL.createObjectURL(blob);
          try {
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = () => reject(new Error('Failed to decode image.'));
              el.src = url;
            });
            offscreen.width = img.naturalWidth;
            offscreen.height = img.naturalHeight;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, offscreen.width, offscreen.height);
            ctx.drawImage(img, 0, 0);
            if (active) setTotalPages(1);
          } finally {
            URL.revokeObjectURL(url);
          }
        } else {
          const copy = new Uint8Array(exhibit.data.slice(0));
          const task = pdfjsLib.getDocument({
            data: copy,
            useSystemFonts: false,
            disableAutoFetch: true,
            verbosity: 0,
          });
          const pdf = await task.promise;
          try {
            if (active) setTotalPages(pdf.numPages);
            const safePage = Math.min(Math.max(1, pageNo), pdf.numPages);
            const page = await pdf.getPage(safePage);
            const viewport = page.getViewport({ scale: RENDER_SCALE });
            offscreen.width = Math.ceil(viewport.width);
            offscreen.height = Math.ceil(viewport.height);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, offscreen.width, offscreen.height);
            await page.render({ canvasContext: ctx, viewport, canvas: offscreen }).promise;
          } finally {
            await task.destroy();
          }
        }

        if (!active) return;
        baseImageRef.current = offscreen;
        redrawCanvas(pageNo);
        setErrorMsg(null);
        setRenderedPageKey(targetKey);
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to render page.');
          setRenderedPageKey(targetKey);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [exhibit, pageNo, redrawCanvas]);

  useEffect(() => {
    redrawCanvas(pageNo);
  }, [pageNo, rectsByPage, redrawCanvas]);

  useEffect(() => {
    if (!exhibit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exhibit, onClose]);

  if (!exhibit) return null;

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) * el.width) / box.width,
      y: ((e.clientY - box.top) * el.height) / box.height,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (moveMode || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = getCanvasPoint(e);
    previewRectRef.current = null;
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current || !e.isPrimary) return;
    const cur = getCanvasPoint(e);
    const rect: Rect = {
      x: Math.min(cur.x, dragStartRef.current.x),
      y: Math.min(cur.y, dragStartRef.current.y),
      w: Math.abs(cur.x - dragStartRef.current.x),
      h: Math.abs(cur.y - dragStartRef.current.y),
    };
    previewRectRef.current = rect;
    redrawCanvas(pageNo, rect);
  };

  const handlePointerUp = () => {
    const rect = previewRectRef.current;
    dragStartRef.current = null;
    previewRectRef.current = null;
    if (!rect || rect.w < 4 || rect.h < 4) {
      redrawCanvas(pageNo);
      return;
    }
    setRectsByPage((prev) => ({
      ...prev,
      [pageNo]: [...(prev[pageNo] ?? []), rect],
    }));
  };

  // The browser took over the gesture (such as a pinch zoom), so drop the unfinished box
  const handlePointerCancel = () => {
    dragStartRef.current = null;
    previewRectRef.current = null;
    redrawCanvas(pageNo);
  };

  const undoLastRect = () => {
    setRectsByPage((prev) => {
      const list = prev[pageNo] ?? [];
      if (list.length === 0) return prev;
      return { ...prev, [pageNo]: list.slice(0, -1) };
    });
  };

  const clearPageRects = () => {
    setRectsByPage((prev) => ({ ...prev, [pageNo]: [] }));
    setPiiStatus(null);
  };

  const scanPageForPii = async () => {
    if (!exhibit || exhibit.kind !== 'pdf') {
      setPiiStatus('Auto-scan works on text-based PDFs. Draw boxes manually on images.');
      return;
    }
    setScanningPii(true);
    setPiiStatus(null);
    setErrorMsg(null);
    try {
      const terms = customTerms
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length >= 2);
      const copy = new Uint8Array(exhibit.data.slice(0));
      const task = pdfjsLib.getDocument({
        data: copy,
        useSystemFonts: false,
        disableAutoFetch: true,
        verbosity: 0,
      });
      const pdf = await task.promise;
      try {
        const safePage = Math.min(Math.max(1, pageNo), pdf.numPages);
        const page = await pdf.getPage(safePage);
        const viewport = page.getViewport({ scale: RENDER_SCALE });
        const textContent = await page.getTextContent();
        const foundRects: Rect[] = [];
        const allMatches = [];

        for (const rawItem of textContent.items) {
          if (!('str' in rawItem) || !rawItem.str) continue;
          const matches = detectPiiInText(rawItem.str, terms);
          if (matches.length === 0) continue;
          allMatches.push(...matches);
          const [, , , , tx, ty] = rawItem.transform as number[];
          const itemW = rawItem.width || Math.max(8, rawItem.str.length * 5);
          const itemH = rawItem.height || Math.abs((rawItem.transform as number[])[3]) || 12;
          const strLen = rawItem.str.length || 1;
          for (const m of matches) {
            const x1 = tx + (m.start / strLen) * itemW;
            const x2 = tx + (m.end / strLen) * itemW;
            const [vx1, vy1] = viewport.convertToViewportPoint(x1, ty - 2);
            const [vx2, vy2] = viewport.convertToViewportPoint(x2, ty + itemH + 2);
            const x = Math.min(vx1, vx2) - 2;
            const y = Math.min(vy1, vy2) - 2;
            const w = Math.abs(vx2 - vx1) + 4;
            const h = Math.abs(vy2 - vy1) + 4;
            if (w > 2 && h > 2) {
              foundRects.push({ x, y, w, h });
            }
          }
        }

        if (foundRects.length === 0) {
          setPiiStatus(`No PII patterns found on page ${safePage}. Draw boxes manually if needed.`);
        } else {
          setRectsByPage((prev) => ({
            ...prev,
            [safePage]: [...(prev[safePage] ?? []), ...foundRects],
          }));
          const summary = summarizePiiMatches(allMatches);
          const breakdown = Object.entries(summary)
            .filter(([, count]) => count > 0)
            .map(([kind, count]) => `${count} ${kind}`)
            .join(', ');
          setPiiStatus(
            `Added ${foundRects.length} box${foundRects.length === 1 ? '' : 'es'} on page ${safePage} (${breakdown}). Review before exporting.`,
          );
        }
      } finally {
        await task.destroy();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to scan page for PII.');
    } finally {
      setScanningPii(false);
    }
  };

  const buildFlattenedRedactedPdf = async (): Promise<{ bytes: Uint8Array; fileName: string }> => {
    const outPdf = await PDFDocument.create();
    const outName = `${exhibit.fileName.replace(/\.[^.]+$/, '')}_REDACTED.pdf`;

    if (exhibit.kind === 'image') {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      const blob = new Blob([exhibit.data], { type: exhibit.mimeType });
      const url = URL.createObjectURL(blob);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Failed to load image.'));
          el.src = url;
        });
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        ctx.fillStyle = '#000000';
        for (const r of rectsByPage[1] ?? []) {
          ctx.fillRect(r.x, r.y, r.w, r.h);
        }
        const dataUrl = canvas.toDataURL('image/png');
        const base64 = dataUrl.split(',')[1] ?? '';
        const bin = atob(base64);
        const pngBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) pngBytes[i] = bin.charCodeAt(i);
        const embedded = await outPdf.embedPng(pngBytes);
        const page = outPdf.addPage([canvas.width, canvas.height]);
        page.drawImage(embedded, { x: 0, y: 0, width: canvas.width, height: canvas.height });
      } finally {
        URL.revokeObjectURL(url);
      }
    } else {
      const copy = new Uint8Array(exhibit.data.slice(0));
      const task = pdfjsLib.getDocument({
        data: copy,
        useSystemFonts: false,
        disableAutoFetch: true,
        verbosity: 0,
      });
      const srcPdf = await task.promise;
      try {
        for (let p = 1; p <= srcPdf.numPages; p++) {
          const srcPage = await srcPdf.getPage(p);
          const viewport = srcPage.getViewport({ scale: RENDER_SCALE });
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable.');

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await srcPage.render({ canvasContext: ctx, viewport, canvas }).promise;

          ctx.fillStyle = '#000000';
          for (const r of rectsByPage[p] ?? []) {
            ctx.fillRect(r.x, r.y, r.w, r.h);
          }

          const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
          const base64 = dataUrl.split(',')[1] ?? '';
          const bin = atob(base64);
          const jpgBytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) jpgBytes[i] = bin.charCodeAt(i);

          const embedded = await outPdf.embedJpg(jpgBytes);
          const ptWidth = viewport.width / RENDER_SCALE;
          const ptHeight = viewport.height / RENDER_SCALE;
          const outPage = outPdf.addPage([ptWidth, ptHeight]);
          outPage.drawImage(embedded, { x: 0, y: 0, width: ptWidth, height: ptHeight });
        }
      } finally {
        await task.destroy();
      }
    }

    const bytes = await outPdf.save();
    return { bytes, fileName: outName };
  };

  const handleExportDownload = async () => {
    setExporting(true);
    setErrorMsg(null);
    try {
      const { bytes, fileName } = await buildFlattenedRedactedPdf();
      const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Redaction export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleAddRedactedToBundle = async () => {
    if (!onSaveRedactedToBundle) return;
    setExporting(true);
    setErrorMsg(null);
    try {
      const { bytes, fileName } = await buildFlattenedRedactedPdf();
      const file = new File([bytes.slice().buffer], fileName, { type: 'application/pdf' });
      await onSaveRedactedToBundle(file);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add redacted copy to bundle.');
    } finally {
      setExporting(false);
    }
  };

  const currentRects = rectsByPage[pageNo] ?? [];
  const totalBoxes = Object.values(rectsByPage).reduce((sum, list) => sum + list.length, 0);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="modal-card redact-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="redact-title"
      >
        <header className="modal-header">
          <div>
            <strong id="redact-title">
              True PDF Redaction — {exhibit.code} ({exhibit.fileName})
            </strong>
          </div>
          <div className="actions">
            <div className="redact-export">
              {onSaveRedactedToBundle && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => void handleAddRedactedToBundle()}
                  disabled={exporting || totalBoxes === 0}
                >
                  <PlusCircle size={13} aria-hidden="true" />
                  <span>
                    Add Redacted Copy<span className="redact-wide-only"> to Bundle</span>
                  </span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleExportDownload()}
                disabled={exporting}
              >
                <Download size={13} aria-hidden="true" />
                <span>
                  {exporting ? (
                    'Flattening…'
                  ) : (
                    <>
                      Export <span className="redact-wide-only">Flattened </span>PDF
                    </>
                  )}
                </span>
              </button>
            </div>
            <DialogQuickExit />
            <button type="button" className="btn btn-icon" aria-label="Close" onClick={onClose} title="Close (Esc)">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="redact-toolbar">
          <span className="text-muted" style={{ fontSize: '0.78125rem' }}>
            Drag rectangles over sensitive text.{' '}
            <span className="redact-wide-only">
              Export rasterizes every page at ~150–200 DPI so underlying text cannot be selected or
              copied.{' '}
            </span>
            Original exhibit stays untouched.
          </span>
          <div className="actions">
            {exhibit.kind === 'pdf' && (
              <>
                <input
                  className="input"
                  style={{ width: 170, fontSize: '0.78125rem', padding: '5px 8px' }}
                  aria-label="Extra names or terms to redact, comma-separated"
                  placeholder="Extra names (a, b)…"
                  value={customTerms}
                  onChange={(e) => setCustomTerms(e.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  disabled={loadingPage || scanningPii}
                  onClick={() => void scanPageForPii()}
                >
                  <ScanSearch size={13} aria-hidden="true" />{' '}
                  {scanningPii ? 'Scanning…' : 'Scan PII'}
                </button>
              </>
            )}
            <button
              type="button"
              className="btn"
              disabled={pageNo <= 1 || loadingPage}
              onClick={() => setPageNo((p) => p - 1)}
            >
              Prev
            </button>
            <span className="tabular-nums" style={{ fontSize: '0.78125rem', fontWeight: 600 }}>
              Page {pageNo} / {totalPages} ({currentRects.length} box
              {currentRects.length === 1 ? '' : 'es'})
            </span>
            <button
              type="button"
              className="btn"
              disabled={pageNo >= totalPages || loadingPage}
              onClick={() => setPageNo((p) => p + 1)}
            >
              Next
            </button>
            <button
              type="button"
              className="btn"
              onClick={undoLastRect}
              disabled={currentRects.length === 0 || exporting}
            >
              <Undo2 size={13} aria-hidden="true" /> Undo Box
            </button>
            <button
              type="button"
              className="btn"
              onClick={clearPageRects}
              disabled={currentRects.length === 0 || exporting}
            >
              <Eraser size={13} aria-hidden="true" /> Clear Page
            </button>
            <button
              type="button"
              className="btn redact-move-btn"
              aria-pressed={moveMode}
              onClick={() => setMoveMode((on) => !on)}
            >
              <Move size={13} aria-hidden="true" /> Move Page
            </button>
          </div>
        </div>

        {piiStatus && (
          <div className="banner banner-ok" role="status" aria-live="polite" style={{ margin: '8px 14px 0' }}>
            <span>{piiStatus}</span>
          </div>
        )}

        {errorMsg && (
          <div className="banner banner-error" style={{ margin: '8px 14px 0' }}>
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="redact-canvas-wrap">
          {loadingPage && <div className="empty-state">Rendering page locally…</div>}
          <canvas
            ref={canvasRef}
            className={`redact-canvas ${moveMode ? 'is-moving' : ''}`}
            style={{ display: loadingPage ? 'none' : 'block' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
          />
        </div>
      </section>
    </div>
  );
}
