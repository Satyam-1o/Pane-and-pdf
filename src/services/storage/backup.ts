// Portable library backups: one ZIP with the current PDFs, their version
// history, and per-document preferences (including editable annotations).
import JSZip from 'jszip';
import type { DocMeta, HistoryMeta } from './storageService';
import {
  getDocumentBlob,
  getHistoryBlob,
  getPref,
  listDocuments,
  listHistory,
  restoreDocument,
} from './storageService';

// Stored-data compatibility: keep the original format ID so backups made before
// the PDFLab rebrand still import.
export const BACKUP_FORMAT = 'pane-and-pdf-backup';
export const BACKUP_VERSION = 1;

interface HistoryEntry {
  meta: HistoryMeta;
  file: string;
}

interface PrefEntry {
  key: string;
  file: string;
}

interface DocumentEntry {
  meta: DocMeta;
  file: string;
  history: HistoryEntry[];
  prefs: PrefEntry[];
}

interface Manifest {
  format: string;
  version: number;
  exportedAt: number;
  documents: DocumentEntry[];
}

export interface ImportSummary {
  imported: number;
  skipped: number;
  errors: string[];
}

export async function exportBackup(): Promise<Blob> {
  const zip = new JSZip();
  const documents: DocumentEntry[] = [];

  for (const meta of await listDocuments()) {
    const blob = await getDocumentBlob(meta.id);
    if (!blob) continue;
    const id = meta.id; // UUIDs are safe as file names
    const file = `documents/${id}.pdf`;
    zip.file(file, blob);

    const history: HistoryEntry[] = [];
    for (const version of await listHistory(id)) {
      const old = await getHistoryBlob(version.id);
      if (!old) continue;
      const historyFile = `history/${version.id}.pdf`;
      zip.file(historyFile, old);
      history.push({ meta: version, file: historyFile });
    }

    const prefs: PrefEntry[] = [];
    const annotations = await getPref<unknown>(`annot:${id}`, null);
    if (annotations !== null) {
      const prefFile = `prefs/${id}-annotations.json`;
      zip.file(prefFile, JSON.stringify(annotations));
      prefs.push({ key: `annot:${id}`, file: prefFile });
    }
    const base = await getPref<Blob | null>(`annot-base:${id}`, null);
    if (base) {
      const prefFile = `prefs/${id}-base.pdf`;
      zip.file(prefFile, base);
      prefs.push({ key: `annot-base:${id}`, file: prefFile });
    }

    documents.push({ meta, file, history, prefs });
  }

  const manifest: Manifest = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    documents,
  };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  const bytes = await zip.generateAsync({ type: 'uint8array' });
  return new Blob([bytes as BlobPart], { type: 'application/zip' });
}

const readBlob = async (
  zip: JSZip,
  path: string,
  type = 'application/pdf',
): Promise<Blob | null> => {
  const bytes = await zip.file(path)?.async('uint8array');
  return bytes ? new Blob([bytes as BlobPart], { type }) : null;
};

export async function importBackup(source: Blob): Promise<ImportSummary> {
  const zip = await JSZip.loadAsync(source);
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) throw new Error('This file is not a PDFLab backup.');
  let manifest: Manifest;
  try {
    manifest = JSON.parse(await manifestFile.async('string')) as Manifest;
  } catch {
    throw new Error('The backup manifest could not be read.');
  }
  if (manifest.format !== BACKUP_FORMAT || manifest.version !== BACKUP_VERSION) {
    throw new Error('Unsupported backup format or version.');
  }

  const summary: ImportSummary = { imported: 0, skipped: 0, errors: [] };
  for (const entry of manifest.documents ?? []) {
    try {
      if (!entry?.meta?.id || !entry.meta.name || !entry.file) {
        throw new Error('Invalid document entry.');
      }
      const blob = await readBlob(zip, entry.file);
      if (!blob) throw new Error(`Missing PDF file for "${entry.meta.name}".`);

      const history = [];
      for (const version of entry.history ?? []) {
        const old = await readBlob(zip, version.file);
        if (old) history.push({ meta: version.meta, blob: old });
      }

      const prefs = [];
      for (const pref of entry.prefs ?? []) {
        const file = zip.file(pref.file);
        if (!file) continue;
        const value = pref.key.startsWith('annot-base:')
          ? await readBlob(zip, pref.file)
          : JSON.parse(await file.async('string'));
        prefs.push({ key: pref.key, value });
      }

      const added = await restoreDocument({ meta: entry.meta, blob, history, prefs });
      if (added) summary.imported++;
      else summary.skipped++;
    } catch (cause) {
      summary.errors.push(
        `${entry?.meta?.name ?? 'Unknown document'}: ${cause instanceof Error ? cause.message : String(cause)}`,
      );
    }
  }
  return summary;
}
