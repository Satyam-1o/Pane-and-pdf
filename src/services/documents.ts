// Import/validate PDFs into the local library.
import { loadPdf } from './pdf/pdfjs';
import { saveDocument, type DocMeta } from './storage/storageService';
import { LIMITS } from '../config/app';

export interface ImportResult {
  saved: DocMeta[];
  errors: string[];
}

export async function importPdfFiles(
  files: File[],
  onProgress?: (fraction: number) => void,
): Promise<ImportResult> {
  const saved: DocMeta[] = [];
  const errors: string[] = [];
  for (const [i, file] of files.entries()) {
    try {
      if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name))
        throw new Error('Not a PDF file.');
      if (file.size > LIMITS.warnFileMB * 1048576) {
        throw new Error(
          `Larger than ${LIMITS.warnFileMB} MB — this may exceed your browser's memory.`,
        );
      }
      const pdf = await loadPdf(file);
      const pageCount = pdf.numPages;
      await pdf.destroy();
      saved.push(await saveDocument(file, { name: file.name, pageCount, origin: 'upload' }));
    } catch (cause) {
      errors.push(`${file.name}: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
    onProgress?.((i + 1) / files.length);
  }
  return { saved, errors };
}

export async function saveResultPdf(blob: Blob, name: string, origin: string): Promise<DocMeta> {
  const pdf = await loadPdf(blob);
  const pageCount = pdf.numPages;
  await pdf.destroy();
  return saveDocument(blob, { name, pageCount, origin });
}
