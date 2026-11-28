// The single source of truth for the main-thread <-> worker contract.
import type { AnnotationItem } from '../../types/annotation';
import type { NormalizedImage } from '../../types/image';

export type PageMode = 'a4' | 'fit' | 'exact';

export interface TaskPayloads {
  merge: { buffers: ArrayBuffer[] };
  split: { buffer: ArrayBuffer; groups: number[][] };
  organize: { buffer: ArrayBuffer; pages: Array<{ index: number; rotate: number }> };
  imagesToPdf: { images: NormalizedImage[]; mode: PageMode };
  annotate: { buffer: ArrayBuffer; items: AnnotationItem[] };
  optimize: { buffer: ArrayBuffer };
}

export interface TaskResults {
  merge: Uint8Array;
  split: Uint8Array[];
  organize: Uint8Array;
  imagesToPdf: Uint8Array;
  annotate: Uint8Array;
  optimize: Uint8Array;
}

export type TaskName = keyof TaskPayloads;

export type WorkerRequest = {
  [K in TaskName]: { id: number; task: K; payload: TaskPayloads[K] };
}[TaskName];

export type WorkerResponse =
  | { id: number; type: 'progress'; value: number }
  | { id: number; type: 'done'; result: TaskResults[keyof TaskResults] }
  | { id: number; type: 'error'; message: string };

export type TaskHandlers = {
  [K in TaskName]: (
    payload: TaskPayloads[K],
    progress: (value: number) => void,
  ) => Promise<TaskResults[K]>;
};

/** The worker's global scope, cast from globalThis so no WebWorker/DOM lib conflict arises. */
export interface WorkerContext {
  onmessage: ((event: { data: WorkerRequest }) => void) | null;
  postMessage(message: WorkerResponse, transfer?: Transferable[]): void;
}
