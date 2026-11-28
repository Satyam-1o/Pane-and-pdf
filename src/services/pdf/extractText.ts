// Recover editable text from PDF.js text items. Layout is approximate: the
// goal is a usable Word draft, not a pixel-perfect reconstruction.
import type { TextLine } from '../../lib/textPdf';
import { loadPdf } from './pdfjs';

export interface PdfTextItem {
  str?: string;
  transform: number[];
  width?: number;
  height?: number;
}

export interface TextRow {
  y: number;
  text: string;
  size: number;
}

export interface ExtractedPdf {
  lines: TextLine[];
  pageCount: number;
}

const BULLET = /^[•●◦▪\-–—]\s*/;
const sizeOf = (item: PdfTextItem): number =>
  Math.hypot(item.transform[2] ?? 0, item.transform[3] ?? 0) || item.height || 12;

/** Group positioned text fragments into reading-order rows. */
export function buildTextRows(items: PdfTextItem[]): TextRow[] {
  const rows: Array<{
    y: number;
    size: number;
    parts: Array<{ x: number; end: number; text: string }>;
  }> = [];

  for (const item of items) {
    if (typeof item.str !== 'string' || !item.str.trim() || item.transform.length < 6) continue;
    const x = item.transform[4]!;
    const y = item.transform[5]!;
    const size = sizeOf(item);
    let row = rows.find((candidate) => Math.abs(candidate.y - y) <= Math.max(2, size * 0.6));
    if (!row) {
      row = { y, size, parts: [] };
      rows.push(row);
    }
    row.size = Math.max(row.size, size);
    row.parts.push({
      x,
      end: x + (item.width ?? item.str.length * size * 0.5),
      text: item.str,
    });
  }

  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => {
      row.parts.sort((a, b) => a.x - b.x);
      let text = '';
      let previous: { end: number; size: number } | null = null;
      for (const part of row.parts) {
        const gap = previous ? part.x - previous.end : 0;
        const separator = previous && gap > Math.max(1.5, previous.size * 0.35) ? ' ' : '';
        text += separator + part.text;
        previous = { end: part.end, size: row.size };
      }
      return { y: row.y, size: row.size, text: text.replace(/\s+/g, ' ').trim() };
    })
    .filter((row) => row.text);
}

/** Extract a rough editable document from every page of a PDF. */
export async function extractPdfText(
  blob: Blob,
  onProgress?: (fraction: number) => void,
): Promise<ExtractedPdf> {
  const pdf = await loadPdf(blob);
  const lines: TextLine[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = buildTextRows(content.items as PdfTextItem[]);
      const sizes = rows.map((row) => row.size).sort((a, b) => a - b);
      const median = sizes[Math.floor(sizes.length / 2)] ?? 12;
      let previousY: number | null = null;

      for (const row of rows) {
        if (previousY !== null && previousY - row.y > Math.max(row.size * 2.5, 18)) {
          lines.push({ kind: 'body', text: '' });
        }
        let kind: TextLine['kind'] =
          row.size > median * 1.7 ? 'h1' : row.size > median * 1.25 ? 'h2' : 'body';
        let text = row.text;
        if (BULLET.test(text)) {
          kind = 'bullet';
          text = text.replace(BULLET, '');
        }
        lines.push({ kind, text });
        previousY = row.y;
      }
      if (lines.length && lines[lines.length - 1]!.text && pageNumber < pdf.numPages) {
        lines.push({ kind: 'body', text: '' });
      }
      page.cleanup();
      onProgress?.(pageNumber / pdf.numPages);
    }
    while (lines.length && !lines[lines.length - 1]!.text) lines.pop();
    return { lines, pageCount: pdf.numPages };
  } finally {
    await pdf.destroy();
  }
}
