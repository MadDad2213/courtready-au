/**
 * Large libraries load on demand so they don't hold up the first screen.
 * preloadHeavyModules() then fetches them in the background, so they are ready before
 * they are needed and stay available if the site updates or the connection drops.
 */
export const TOOL_LOAD_ERROR =
  'This tool could not be downloaded. Check your connection and try again. If it still fails, reload the page.';

/** Replaces the browser's technical import error with one people can act on. */
async function orLoadError<T>(load: Promise<T>): Promise<T> {
  try {
    return await load;
  } catch {
    throw new Error(TOOL_LOAD_ERROR);
  }
}

export const loadPdfLib = () => orLoadError(import('pdf-lib'));

export const loadPdfBuilder = () => orLoadError(import('./pdfBuilder'));

export async function loadJsZip() {
  return (await orLoadError(import('jszip'))).default;
}

export async function loadPdfjs() {
  const [pdfjsLib, worker] = await orLoadError(
    Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]),
  );
  pdfjsLib.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjsLib;
}

/** Starts the background load once the browser is idle. Returns a cancel function. */
export function preloadHeavyModules(): () => void {
  const load = () => {
    void Promise.allSettled([loadPdfLib(), loadPdfBuilder(), loadJsZip(), loadPdfjs()]);
  };
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(load, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(load, 1500);
  return () => window.clearTimeout(id);
}
