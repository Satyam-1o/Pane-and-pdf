import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllDocuments,
  deleteDocument,
  getDocumentBlob,
  getDocumentMeta,
  getHistoryBlob,
  getPref,
  listDocuments,
  listHistory,
  replaceDocumentBlob,
  saveDocument,
  setPref,
} from './storageService';

const pdf = (label: string): Blob => new Blob([`%PDF-1.4 ${label}`], { type: 'application/pdf' });

describe('storageService (IndexedDB)', () => {
  beforeEach(async () => {
    vi.stubGlobal('navigator', {});
    await clearAllDocuments();
  });

  afterAll(() => vi.unstubAllGlobals());

  it('saves metadata and blob together, newest first', async () => {
    const first = await saveDocument(pdf('a'), { name: 'a.pdf', pageCount: 2 });
    const second = await saveDocument(pdf('b'), { name: 'b.pdf' });
    expect(first.pageCount).toBe(2);
    expect((await getDocumentBlob(first.id))?.size).toBe(pdf('a').size);
    expect((await listDocuments()).map((d) => d.id)).toEqual([second.id, first.id]);
    expect((await getDocumentMeta(second.id))?.name).toBe('b.pdf');
  });

  it('keeps only the last five versions when a document is replaced', async () => {
    const meta = await saveDocument(pdf('original'), { name: 'doc.pdf' });
    for (let i = 1; i <= 7; i++) {
      await replaceDocumentBlob(meta.id, pdf(`v${i}`), { label: 'Edit' });
    }
    expect((await listHistory(meta.id)).map((v) => v.label)).toEqual(Array(5).fill('Edit'));
    expect(await getHistoryBlob((await listHistory(meta.id))[0]!.id)).not.toBeNull();
    expect(await (await getDocumentBlob(meta.id))!.text()).toBe(`%PDF-1.4 v7`);
    expect((await getDocumentMeta(meta.id))?.updatedAt).toBeGreaterThan(meta.updatedAt);
  });

  it('deletes a document together with its history and annotation prefs', async () => {
    const meta = await saveDocument(pdf('doc'), { name: 'doc.pdf' });
    await replaceDocumentBlob(meta.id, pdf('edited'));
    await setPref(`annot:${meta.id}`, [{ id: 1 }]);
    await setPref(`annot-base:${meta.id}`, pdf('base'));
    await deleteDocument(meta.id);
    expect(await getDocumentMeta(meta.id)).toBeUndefined();
    expect(await getDocumentBlob(meta.id)).toBeNull();
    expect(await listHistory(meta.id)).toEqual([]);
    expect(await getPref(`annot:${meta.id}`, null)).toBeNull();
    expect(await getPref(`annot-base:${meta.id}`, null)).toBeNull();
  });

  it('stores typed preferences with a fallback', async () => {
    expect(await getPref<number>('missing', 42)).toBe(42);
    await setPref('dpi', 300);
    expect(await getPref('dpi', 150)).toBe(300);
  });

  it('reports a missing document when replacing', async () => {
    await expect(replaceDocumentBlob('does-not-exist', pdf('x'))).rejects.toMatchObject({
      code: 'missing',
    });
  });
});
