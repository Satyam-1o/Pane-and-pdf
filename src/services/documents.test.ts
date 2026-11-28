import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./pdf/pdfjs', () => ({ loadPdf: vi.fn() }));
vi.mock('./storage/storageService', () => ({ saveDocument: vi.fn() }));

import { importPdfFiles, saveResultPdf } from './documents';
import { loadPdf } from './pdf/pdfjs';
import { saveDocument } from './storage/storageService';

const file = (name: string, type = 'application/pdf', size = 10): File =>
  ({ name, type, size }) as File;

describe('document import', () => {
  beforeEach(() => {
    vi.mocked(loadPdf).mockReset();
    vi.mocked(saveDocument).mockReset();
    vi.mocked(loadPdf).mockResolvedValue({ numPages: 3, destroy: vi.fn() } as never);
    vi.mocked(saveDocument).mockImplementation(async (_blob, options) => ({
      id: 'saved',
      name: options.name,
      size: 10,
      type: 'application/pdf',
      pageCount: options.pageCount ?? null,
      origin: options.origin ?? 'upload',
      createdAt: 0,
      updatedAt: 0,
    }));
  });

  it('saves valid PDFs with their page count and reports progress', async () => {
    const onProgress = vi.fn();
    const result = await importPdfFiles([file('a.pdf'), file('b.PDF', '')], onProgress);
    expect(result.errors).toEqual([]);
    expect(result.saved.map((d) => d.name)).toEqual(['a.pdf', 'b.PDF']);
    expect(result.saved.every((d) => d.pageCount === 3)).toBe(true);
    expect(onProgress.mock.calls.map(([value]) => value)).toEqual([0.5, 1]);
  });

  it('collects readable errors without aborting the remaining files', async () => {
    const result = await importPdfFiles([file('notes.txt', 'text/plain'), file('c.pdf')]);
    expect(result.errors).toEqual(['notes.txt: Not a PDF file.']);
    expect(result.saved).toHaveLength(1);
  });

  it('rejects files above the configured size warning', async () => {
    const huge = file('huge.pdf', 'application/pdf', 151 * 1048576);
    const result = await importPdfFiles([huge]);
    expect(result.errors[0]).toMatch(/Larger than 150 MB/);
    expect(loadPdf).not.toHaveBeenCalled();
  });

  it('saves generated results with a page count and origin', async () => {
    const meta = await saveResultPdf(new Blob(['pdf']), 'result.pdf', 'merge');
    expect(meta.pageCount).toBe(3);
    expect(meta.origin).toBe('merge');
  });
});
