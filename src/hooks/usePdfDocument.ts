import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { loadPdf } from '../services/pdf/pdfjs';
import { getDocumentBlob, getDocumentMeta, type DocMeta } from '../services/storage/storageService';

interface PdfDocumentState {
  pdf: PDFDocumentProxy | null;
  loading: boolean;
  error: Error | null;
}

interface StoredDocumentState {
  meta: DocMeta | null;
  blob: Blob | null;
  loading: boolean;
  error: Error | null;
}

/** Load a PDF.js document from a Blob; destroys it on change/unmount. */
export function usePdfDocument(blob: Blob | null | undefined): PdfDocumentState {
  const [state, set] = useState<PdfDocumentState>({ pdf: null, loading: !!blob, error: null });
  useEffect(() => {
    if (!blob) {
      set({ pdf: null, loading: false, error: null });
      return undefined;
    }
    let dead = false;
    let doc: PDFDocumentProxy | null = null;
    set((s) => ({ ...s, loading: true }));
    loadPdf(blob)
      .then((p) => {
        if (dead) {
          void p.destroy();
          return;
        }
        doc = p;
        set({ pdf: p, loading: false, error: null });
      })
      .catch((cause: unknown) => {
        if (!dead) {
          set({
            pdf: null,
            loading: false,
            error: cause instanceof Error ? cause : new Error(String(cause)),
          });
        }
      });
    return () => {
      dead = true;
      if (doc) void doc.destroy();
    };
  }, [blob]);
  return state;
}

/** Load metadata + Blob of a stored document by id. */
export function useStoredDocument(id: string | undefined): StoredDocumentState {
  const [state, set] = useState<StoredDocumentState>({
    meta: null,
    blob: null,
    loading: true,
    error: null,
  });
  useEffect(() => {
    let dead = false;
    set({ meta: null, blob: null, loading: true, error: null });
    if (!id) {
      set({
        meta: null,
        blob: null,
        loading: false,
        error: new Error('Document not found in this browser.'),
      });
      return () => {
        dead = true;
      };
    }
    Promise.all([getDocumentMeta(id), getDocumentBlob(id)])
      .then(([meta, blob]) => {
        if (!dead) {
          set({
            meta: meta ?? null,
            blob,
            loading: false,
            error: meta && blob ? null : new Error('Document not found in this browser.'),
          });
        }
      })
      .catch((error: unknown) => {
        if (!dead) {
          set({
            meta: null,
            blob: null,
            loading: false,
            error: error instanceof Error ? error : new Error(String(error)),
          });
        }
      });
    return () => {
      dead = true;
    };
  }, [id]);
  return state;
}
