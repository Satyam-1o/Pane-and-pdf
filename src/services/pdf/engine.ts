// Main-thread client for the PDF Web Worker. Every PDF mutation goes through here.
import type { AnnotationItem } from '../../types/annotation';
import type { NormalizedImage } from '../../types/image';
import type {
  PageMode,
  TaskName,
  TaskPayloads,
  TaskResults,
  WorkerRequest,
  WorkerResponse,
} from './protocol';

let worker: Worker | null = null;
let sequence = 0;

interface PendingTask {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  onProgress?: (value: number) => void;
}

const pending = new Map<number, PendingTask>();

function getWorker(): Worker {
  if (worker) return worker;
  const instance = new Worker(new URL('../../workers/pdf.worker.ts', import.meta.url), {
    type: 'module',
  });
  instance.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
    const task = pending.get(data.id);
    if (!task) return;
    if (data.type === 'progress') {
      task.onProgress?.(data.value);
      return;
    }
    pending.delete(data.id);
    if (data.type === 'error') task.reject(new Error(data.message));
    else task.resolve(data.result);
  };
  instance.onerror = () => {
    pending.forEach((p) =>
      p.reject(
        new Error('The processing worker crashed (the file may be too large for this device).'),
      ),
    );
    pending.clear();
    instance.terminate();
    worker = null;
  };
  worker = instance;
  return instance;
}

export interface RunOptions {
  onProgress?: (value: number) => void;
  transfer?: Transferable[];
}

export function run<K extends TaskName>(
  task: K,
  payload: TaskPayloads[K],
  { onProgress, transfer = [] }: RunOptions = {},
): Promise<TaskResults[K]> {
  return new Promise<TaskResults[K]>((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve: resolve as (value: unknown) => void, reject, onProgress });
    const request: WorkerRequest = { id, task, payload } as WorkerRequest;
    getWorker().postMessage(request, transfer);
  });
}

const asPdf = (bytes: Uint8Array): Blob =>
  new Blob([bytes as BlobPart], { type: 'application/pdf' });
const buffers = (blobs: Blob[]): Promise<ArrayBuffer[]> =>
  Promise.all(blobs.map((blob) => blob.arrayBuffer()));

export const pdfOps = {
  async merge(blobs: Blob[], options?: RunOptions): Promise<Blob> {
    const parts = await buffers(blobs);
    return asPdf(await run('merge', { buffers: parts }, { ...options, transfer: parts }));
  },
  /** groups: array of zero-based page index arrays -> array of PDF blobs */
  async split(blob: Blob, groups: number[][], options?: RunOptions): Promise<Blob[]> {
    const [buffer] = await buffers([blob]);
    if (!buffer) throw new Error('Could not read the PDF.');
    const results = await run('split', { buffer, groups }, { ...options, transfer: [buffer] });
    return results.map(asPdf);
  },
  /** pages: [{ index, rotate }] in final order (omit = delete, repeat = duplicate) */
  async organize(
    blob: Blob,
    pages: Array<{ index: number; rotate: number }>,
    options?: RunOptions,
  ): Promise<Blob> {
    const [buffer] = await buffers([blob]);
    if (!buffer) throw new Error('Could not read the PDF.');
    return asPdf(await run('organize', { buffer, pages }, { ...options, transfer: [buffer] }));
  },
  /** images: [{ buffer, type:'jpg'|'png', pageWidth?, pageHeight? }], mode: 'a4' | 'fit' | 'exact' */
  async imagesToPdf(
    images: NormalizedImage[],
    mode: PageMode,
    options?: RunOptions,
  ): Promise<Blob> {
    return asPdf(
      await run(
        'imagesToPdf',
        { images, mode },
        { ...options, transfer: images.map((image) => image.buffer) },
      ),
    );
  },
  /** items: annotation objects (see src/types/annotation.ts) */
  async annotate(blob: Blob, items: AnnotationItem[], options?: RunOptions): Promise<Blob> {
    const [buffer] = await buffers([blob]);
    if (!buffer) throw new Error('Could not read the PDF.');
    return asPdf(await run('annotate', { buffer, items }, { ...options, transfer: [buffer] }));
  },
  async optimize(blob: Blob, options?: RunOptions): Promise<Blob> {
    const [buffer] = await buffers([blob]);
    if (!buffer) throw new Error('Could not read the PDF.');
    return asPdf(await run('optimize', { buffer }, { ...options, transfer: [buffer] }));
  },
};
