// Public storage API used by the rest of the app. Documents live ONLY in this browser.
import { StorageError, getAll, getAllFromIndex, getAllKeysFromIndex, getOne, req, tx } from './db';
import { LIMITS } from '../../config/app';
import { formatBytes } from '../../lib/format';

export interface DocMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  pageCount?: number | null;
  origin: string;
  createdAt: number;
  updatedAt: number;
}

export interface HistoryMeta {
  id: string;
  docId: string;
  label: string;
  createdAt: number;
  size: number;
  pageCount?: number | null;
}

interface HistoryRecord extends HistoryMeta {
  blob: Blob;
}

interface PrefRecord {
  key: string;
  value: unknown;
}

export interface StorageUsage {
  usage: number;
  quota: number;
  persisted: boolean;
  docCount: number;
}

export interface SaveOptions {
  name: string;
  pageCount?: number | null;
  origin?: string;
}

const uid = (): string => crypto.randomUUID();

export async function getUsage(): Promise<StorageUsage> {
  const base: StorageUsage = { usage: 0, quota: 0, persisted: false, docCount: 0 };
  try {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      base.usage = estimate.usage ?? 0;
      base.quota = estimate.quota ?? 0;
    }
    if (navigator.storage?.persisted) base.persisted = await navigator.storage.persisted();
    base.docCount = (await listDocuments()).length;
  } catch {
    // usage is informational
  }
  return base;
}

export async function requestPersistence(): Promise<boolean> {
  return navigator.storage?.persist ? navigator.storage.persist() : false;
}

export async function checkQuota(bytes: number): Promise<void> {
  if (!navigator.storage?.estimate) return;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  if (quota && usage + bytes > quota * 0.95) {
    throw new StorageError(
      'quota',
      `Not enough browser storage for ${formatBytes(bytes)}. Free up space by deleting documents from the Library.`,
    );
  }
}

export async function saveDocument(blob: Blob, options: SaveOptions): Promise<DocMeta> {
  const { name, pageCount = null, origin = 'upload' } = options;
  await checkQuota(blob.size * 1.2);
  const now = Date.now();
  const meta: DocMeta = {
    id: uid(),
    name,
    size: blob.size,
    type: blob.type || 'application/pdf',
    pageCount,
    origin,
    createdAt: now,
    updatedAt: now,
  };
  await tx(['documents', 'blobs'], 'readwrite', (documents, blobs) =>
    Promise.all([req(documents.put(meta)), req(blobs.put({ id: meta.id, blob }))]),
  );
  return meta;
}

export async function listDocuments(): Promise<DocMeta[]> {
  const all = await tx('documents', 'readonly', (documents) => getAll<DocMeta>(documents));
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export const getDocumentMeta = (id: string): Promise<DocMeta | undefined> =>
  tx('documents', 'readonly', (documents) => getOne<DocMeta>(documents, id));

export async function getDocumentBlob(id: string): Promise<Blob | null> {
  const record = await tx('blobs', 'readonly', (blobs) =>
    getOne<{ id: string; blob: Blob }>(blobs, id),
  );
  return record?.blob ?? null;
}

/** Replace a document's content, keeping the previous version in history. */
export async function replaceDocumentBlob(
  id: string,
  blob: Blob,
  options: { label?: string; pageCount?: number } = {},
): Promise<void> {
  const { label = 'Edit', pageCount } = options;
  await checkQuota(blob.size * 2.2);
  await tx(['documents', 'blobs', 'history'], 'readwrite', async (documents, blobs, history) => {
    const [meta, old] = await Promise.all([
      getOne<DocMeta>(documents, id),
      getOne<{ id: string; blob: Blob }>(blobs, id),
    ]);
    if (!meta || !old) throw new StorageError('missing', 'Document no longer exists.');
    const version: HistoryRecord = {
      id: uid(),
      docId: id,
      label,
      createdAt: Date.now(),
      size: meta.size,
      pageCount: meta.pageCount,
      blob: old.blob,
    };
    await req(history.put(version));
    const versions = (await getAllFromIndex<HistoryMeta>(history.index('docId'), id)).sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    await Promise.all(
      versions.slice(LIMITS.maxHistoryPerDoc).map((v) => req(history.delete(v.id))),
    );
    await Promise.all([
      req(
        documents.put({
          ...meta,
          size: blob.size,
          pageCount: pageCount ?? meta.pageCount,
          updatedAt: Date.now(),
        }),
      ),
      req(blobs.put({ id, blob })),
    ]);
  });
}

export async function listHistory(docId: string): Promise<HistoryMeta[]> {
  const records = await tx('history', 'readonly', (history) =>
    getAllFromIndex<HistoryRecord>(history.index('docId'), docId),
  );
  return records
    .map((r): HistoryMeta => ({
      id: r.id,
      docId: r.docId,
      label: r.label,
      createdAt: r.createdAt,
      size: r.size,
      pageCount: r.pageCount,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getHistoryBlob(historyId: string): Promise<Blob | null> {
  const record = await tx('history', 'readonly', (history) =>
    getOne<HistoryRecord>(history, historyId),
  );
  return record?.blob ?? null;
}

export async function renameDocument(id: string, name: string): Promise<void> {
  await tx('documents', 'readwrite', async (documents) => {
    const meta = await getOne<DocMeta>(documents, id);
    if (meta) await req(documents.put({ ...meta, name }));
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await tx(
    ['documents', 'blobs', 'history', 'prefs'],
    'readwrite',
    async (documents, blobs, history, prefs) => {
      const versionKeys = await getAllKeysFromIndex(history.index('docId'), id);
      await Promise.all([
        req(documents.delete(id)),
        req(blobs.delete(id)),
        req(prefs.delete(`annot:${id}`)),
        req(prefs.delete(`annot-base:${id}`)),
        ...versionKeys.map((key) => req(history.delete(key))),
      ]);
    },
  );
}

export async function clearAllDocuments(): Promise<void> {
  await tx(
    ['documents', 'blobs', 'history', 'prefs'],
    'readwrite',
    (documents, blobs, history, prefs) =>
      Promise.all([
        req(documents.clear()),
        req(blobs.clear()),
        req(history.clear()),
        req(prefs.clear()),
      ]),
  );
}

export interface RestoreDocument {
  meta: DocMeta;
  blob: Blob;
  history?: Array<{ meta: HistoryMeta; blob: Blob }>;
  prefs?: Array<{ key: string; value: unknown }>;
}

/** Insert a backed-up document with its original id, history and preferences. */
export async function restoreDocument(record: RestoreDocument): Promise<boolean> {
  const bytes =
    record.blob.size + (record.history ?? []).reduce((sum, version) => sum + version.blob.size, 0);
  await checkQuota(bytes * 1.2);
  return tx(
    ['documents', 'blobs', 'history', 'prefs'],
    'readwrite',
    async (documents, blobs, history, prefs) => {
      if (await getOne<DocMeta>(documents, record.meta.id)) return false;
      await req(documents.put(record.meta));
      await req(blobs.put({ id: record.meta.id, blob: record.blob }));
      for (const version of record.history ?? []) {
        await req(history.put({ ...version.meta, blob: version.blob }));
      }
      for (const pref of record.prefs ?? []) {
        await req(prefs.put({ key: pref.key, value: pref.value }));
      }
      return true;
    },
  );
}

export async function getPref<T>(key: string, fallback: T): Promise<T> {
  const record = await tx('prefs', 'readonly', (prefs) => getOne<PrefRecord>(prefs, key));
  return (record?.value as T) ?? fallback;
}

export async function setPref(key: string, value: unknown): Promise<void> {
  await tx('prefs', 'readwrite', (prefs) => req(prefs.put({ key, value })));
}

export async function deletePref(key: string): Promise<void> {
  await tx('prefs', 'readwrite', (prefs) => req(prefs.delete(key)));
}
