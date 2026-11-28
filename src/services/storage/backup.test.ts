import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllDocuments,
  getDocumentBlob,
  getPref,
  listDocuments,
  listHistory,
  replaceDocumentBlob,
  saveDocument,
  setPref,
} from './storageService';
import { exportBackup, importBackup } from './backup';
import { saveAnnotations } from '../annotationPrefs';
import type { AnnotationItem } from '../../types/annotation';

const pdf = (label: string): Blob => new Blob([`%PDF-1.4 ${label}`], { type: 'application/pdf' });
const rect: AnnotationItem = {
  id: 1,
  page: 0,
  type: 'rect',
  color: '#ff0000',
  x: 0.1,
  y: 0.2,
  w: 0.3,
  h: 0.4,
};

describe('library backup', () => {
  beforeEach(async () => {
    vi.stubGlobal('navigator', {});
    await clearAllDocuments();
  });
  afterAll(() => vi.unstubAllGlobals());

  it('round-trips documents, history, annotations and base PDFs', async () => {
    const meta = await saveDocument(pdf('original'), { name: 'doc.pdf', pageCount: 1 });
    await replaceDocumentBlob(meta.id, pdf('edited'), { label: 'Edit', pageCount: 1 });
    await saveAnnotations(meta.id, [rect]);
    await setPref(`annot-base:${meta.id}`, pdf('base'));

    const archive = await exportBackup();
    expect(archive.size).toBeGreaterThan(0);
    await clearAllDocuments();

    const summary = await importBackup(archive);
    expect(summary).toEqual({ imported: 1, skipped: 0, errors: [] });
    const restored = (await listDocuments())[0]!;
    expect(restored.id).toBe(meta.id);
    expect(await (await getDocumentBlob(restored.id))!.text()).toBe('%PDF-1.4 edited');
    expect(await listHistory(restored.id)).toHaveLength(1);
    expect(await getPref<unknown>(`annot:${restored.id}`, null)).toEqual({
      version: 1,
      items: [rect],
    });
    expect((await getPref<Blob | null>(`annot-base:${restored.id}`, null))?.size).toBeGreaterThan(
      0,
    );
  });

  it('skips documents that are already in the library', async () => {
    const meta = await saveDocument(pdf('a'), { name: 'a.pdf' });
    const archive = await exportBackup();
    const summary = await importBackup(archive);
    expect(summary.skipped).toBe(1);
    expect(summary.imported).toBe(0);
    expect((await listDocuments()).map((d) => d.id)).toEqual([meta.id]);
  });

  it('rejects files that are not backups', async () => {
    await expect(importBackup(new Blob(['not a zip']))).rejects.toThrow();
  });
});
