import * as pdfjs from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export function toPdfError(e: unknown): Error {
  const name = (e as { name?: string } | null)?.name;
  if (name === 'PasswordException') {
    return new Error('This PDF is password protected. Remove the password first.');
  }
  if (name && ['InvalidPDFException', 'MissingPDFException', 'FormatError'].includes(name)) {
    return new Error('This file is corrupted or not a valid PDF.');
  }
  return e instanceof Error ? e : new Error(String(e));
}

export async function loadPdf(blob: Blob): Promise<PDFDocumentProxy> {
  const data = new Uint8Array(await blob.arrayBuffer());
  try {
    return await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
  } catch (e) {
    throw toPdfError(e);
  }
}
