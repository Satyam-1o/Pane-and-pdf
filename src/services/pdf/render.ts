// Canvas rendering helpers (PDF.js -> canvas -> Blob).
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

const inflight = new WeakMap<HTMLCanvasElement, RenderTask>();

const context2d = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get a 2D canvas context.');
  return ctx;
};

export interface RenderedPage {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface RenderOptions {
  scale?: number;
  rotation?: number;
  canvas?: HTMLCanvasElement;
  signal?: AbortSignal;
  hiDpi?: boolean;
}

/** Render a page into `canvas` (or a new one). Resolves null if cancelled via `signal`. */
export async function renderPage(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  { scale = 1, rotation = 0, canvas, signal, hiDpi = true }: RenderOptions = {},
): Promise<RenderedPage | null> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale, rotation: (page.rotate + rotation) % 360 });
  const target = canvas ?? document.createElement('canvas');
  const previous = inflight.get(target);
  if (previous) {
    previous.cancel();
    await previous.promise.catch(() => undefined);
  }
  const dpr = canvas && hiDpi ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  target.width = Math.floor(viewport.width * dpr);
  target.height = Math.floor(viewport.height * dpr);
  target.style.width = `${viewport.width}px`;
  target.style.height = `${viewport.height}px`;
  const task = page.render({
    canvasContext: context2d(target),
    viewport,
    transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
  });
  inflight.set(target, task);
  const onAbort = (): void => task.cancel();
  signal?.addEventListener('abort', onAbort);
  try {
    await task.promise;
  } catch (e) {
    if ((e as { name?: string })?.name === 'RenderingCancelledException') return null;
    throw e;
  } finally {
    signal?.removeEventListener('abort', onAbort);
    if (inflight.get(target) === task) inflight.delete(target);
    page.cleanup();
  }
  return { canvas: target, width: viewport.width, height: viewport.height };
}

export const canvasToBlob = (
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality?: number,
): Promise<Blob> =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not encode image (page may be too large).')),
      type,
      quality,
    );
  });

export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}
