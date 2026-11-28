import { useCallback, useEffect, useState } from 'react';
import { listDocuments, type DocMeta } from '../services/storage/storageService';

export interface LibraryState {
  docs: DocMeta[];
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

/** Keeps the document list in sync with IndexedDB. */
export function useLibrary(): LibraryState {
  const [docs, setDocs] = useState<DocMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const refresh = useCallback(async () => {
    try {
      setDocs(await listDocuments());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { docs, loading, error, refresh };
}
