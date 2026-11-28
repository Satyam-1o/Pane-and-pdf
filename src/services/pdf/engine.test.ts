import { describe, expect, it, vi } from 'vitest';

interface Posted {
  request: { id: number; task: string; payload: unknown };
  transfer: Transferable[];
}

class FakeWorker {
  static last: FakeWorker | undefined;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  posted: Posted[] = [];

  constructor() {
    FakeWorker.last = this;
  }

  postMessage(request: Posted['request'], transfer: Transferable[] = []): void {
    this.posted.push({ request, transfer });
  }

  terminate(): void {
    // nothing to clean up
  }
}

/** Each test gets a fresh worker client module so pending tasks cannot leak between tests. */
async function freshEngine() {
  vi.resetModules();
  FakeWorker.last = undefined;
  vi.stubGlobal('Worker', FakeWorker);
  return import('./engine');
}

async function lastPost(): Promise<{ worker: FakeWorker; post: Posted }> {
  await vi.waitFor(() => expect(FakeWorker.last).toBeDefined());
  const worker = FakeWorker.last!;
  const post = worker.posted.at(-1);
  if (!post) throw new Error('The worker received no message.');
  return { worker, post };
}

describe('pdf worker client', () => {
  it('transfers buffers, forwards progress and wraps the result in a PDF blob', async () => {
    const { pdfOps } = await freshEngine();
    const onProgress = vi.fn();
    const pending = pdfOps.merge([new Blob(['a']), new Blob(['b'])], { onProgress });
    const { worker, post } = await lastPost();
    expect(post.request.task).toBe('merge');
    expect((post.request.payload as { buffers: ArrayBuffer[] }).buffers).toHaveLength(2);
    expect(post.transfer).toHaveLength(2);

    const { id } = post.request;
    worker.onmessage?.({ data: { id, type: 'progress', value: 0.5 } } as MessageEvent);
    expect(onProgress).toHaveBeenCalledWith(0.5);
    worker.onmessage?.({
      data: { id, type: 'done', result: new Uint8Array([37, 80, 68, 70]) },
    } as MessageEvent);

    const result = await pending;
    expect(result.type).toBe('application/pdf');
    expect(await result.text()).toBe('%PDF');
  });

  it('rejects on a worker error message', async () => {
    const { pdfOps } = await freshEngine();
    const pending = pdfOps.optimize(new Blob(['x']));
    const { worker, post } = await lastPost();
    worker.onmessage?.({
      data: { id: post.request.id, type: 'error', message: 'corrupt' },
    } as MessageEvent);
    await expect(pending).rejects.toThrow('corrupt');
  });

  it('rejects pending tasks when the worker crashes', async () => {
    const { pdfOps } = await freshEngine();
    const pending = pdfOps.optimize(new Blob(['x']));
    const { worker } = await lastPost();
    worker.onerror?.();
    await expect(pending).rejects.toThrow(/worker crashed/);
  });
});
