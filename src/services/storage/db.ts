// Low-level IndexedDB access. Stores: documents (metadata), blobs (file data), history (previous versions), prefs.
export type StoreName = 'documents' | 'blobs' | 'history' | 'prefs';

export type StorageErrorCode = 'unavailable' | 'quota' | 'missing' | 'failed';

export class StorageError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.cause = cause;
  }
}

// Stored-data compatibility: keep the original IndexedDB name so existing
// local libraries survive the PDFLab rebrand.
const DB_NAME = 'pane-and-pdf';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(
        new StorageError(
          'unavailable',
          'Browser storage is unavailable (private mode or blocked by settings).',
        ),
      );
      return;
    }
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('documents')) {
        db.createObjectStore('documents', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('history')) {
        db.createObjectStore('history', { keyPath: 'id' }).createIndex('docId', 'docId');
      }
      if (!db.objectStoreNames.contains('prefs')) {
        db.createObjectStore('prefs', { keyPath: 'key' });
      }
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () =>
      reject(new StorageError('unavailable', 'Could not open browser storage.', open.error));
    open.onblocked = () =>
      reject(new StorageError('unavailable', 'Browser storage is blocked by another tab.'));
  }).catch((e: unknown) => {
    dbPromise = null;
    throw e;
  });
  return dbPromise;
}

function wrap(err: unknown): StorageError {
  if (err instanceof StorageError) return err;
  if (err instanceof Error && err.name === 'QuotaExceededError') {
    return new StorageError(
      'quota',
      'Browser storage is full. Delete some documents and try again.',
      err,
    );
  }
  return new StorageError('failed', 'A storage operation failed.', err);
}

export const req = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Run fn(...stores) inside one transaction; resolves after the transaction commits. */
export async function tx<T>(
  storeNames: StoreName | StoreName[],
  mode: IDBTransactionMode,
  fn: (...stores: IDBObjectStore[]) => Promise<T> | T,
): Promise<T> {
  const db = await openDB();
  const names = Array.isArray(storeNames) ? storeNames : [storeNames];
  return new Promise<T>((resolve, reject) => {
    let out: T;
    let transaction: IDBTransaction;
    try {
      transaction = db.transaction(names, mode);
    } catch (e) {
      reject(wrap(e));
      return;
    }
    transaction.oncomplete = () => resolve(out);
    transaction.onerror = () => reject(wrap(transaction.error));
    transaction.onabort = () => reject(wrap(transaction.error));
    Promise.resolve()
      .then(() => fn(...names.map((name) => transaction.objectStore(name))))
      .then((value) => {
        out = value;
      })
      .catch((e: unknown) => {
        try {
          transaction.abort();
        } catch {
          // already finished
        }
        reject(wrap(e));
      });
  });
}

/** Typed helpers for the untyped IDBObjectStore.get/getAll results. */
export const getOne = <T>(store: IDBObjectStore, key: IDBValidKey): Promise<T | undefined> =>
  req(store.get(key) as IDBRequest<T | undefined>);

export const getAll = <T>(store: IDBObjectStore): Promise<T[]> =>
  req(store.getAll() as IDBRequest<T[]>);

export const getAllFromIndex = <T>(
  index: IDBIndex,
  query?: IDBValidKey | IDBKeyRange,
): Promise<T[]> => req(index.getAll(query) as IDBRequest<T[]>);

export const getAllKeys = (
  store: IDBObjectStore,
  query?: IDBKeyRange | IDBValidKey,
): Promise<IDBValidKey[]> => req(store.getAllKeys(query) as IDBRequest<IDBValidKey[]>);

export const getAllKeysFromIndex = (
  index: IDBIndex,
  query?: IDBValidKey | IDBKeyRange,
): Promise<IDBValidKey[]> => req(index.getAllKeys(query) as IDBRequest<IDBValidKey[]>);
