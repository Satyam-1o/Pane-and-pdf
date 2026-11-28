// Finds the text already inside a PDF page (PDF.js text layer) and returns clickable "runs"
// with position, size and a best-guess font style. Coordinates are fractions (0..1) of the displayed page.
import * as pdfjs from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import type { TextContent, TextItem } from 'pdfjs-dist/types/src/display/api';
import type { FontFamily } from '../../types/annotation';

const BOLD = /bold|black|heavy|semibold|demi/i;
const ITALIC = /italic|oblique/i;
const MONO = /mono|courier|consolas|menlo|typewriter/i;
const SERIF = /serif|times|georgia|garamond|minion|cambria|palatino|bookman|century/i;

export interface TextRun {
  key: string;
  str: string;
  size: number;
  x: number;
  w: number;
  y: number;
  h: number;
  by: number;
  bold: boolean;
  italic: boolean;
  family: FontFamily;
}

interface RunStyle {
  bold: boolean;
  italic: boolean;
  family: FontFamily;
}

function styleOf(page: PDFPageProxy, content: TextContent, fontName: string): RunStyle {
  let name = '';
  try {
    if (page.commonObjs.has(fontName)) {
      name = String(page.commonObjs.get(fontName)?.name ?? '');
    }
  } catch {
    // font not resolved
  }
  const source = `${name} ${content.styles?.[fontName]?.fontFamily ?? ''}`;
  return {
    bold: BOLD.test(source),
    italic: ITALIC.test(source),
    family: MONO.test(source)
      ? 'mono'
      : SERIF.test(source) && !/sans/i.test(source)
        ? 'serif'
        : 'sans',
  };
}

interface RawRun {
  str: string;
  x: number;
  base: number;
  w: number;
  size: number;
  fontName: string;
}

/** Call after the page has been rendered (fonts are resolved then). Rotated pages/text are skipped. */
export async function getTextRuns(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  scale: number,
): Promise<TextRun[]> {
  const page = await pdf.getPage(pageNumber);
  if (page.rotate % 360 !== 0) return [];
  const viewport = page.getViewport({ scale });
  const content = await page.getTextContent();
  const raw: RawRun[] = [];
  for (const item of content.items) {
    if (!('str' in item) || !item.str.trim()) continue;
    const it = item as TextItem;
    const transform = pdfjs.Util.transform(viewport.transform, it.transform) as number[];
    const size = Math.hypot(transform[0] ?? 0, transform[1] ?? 0);
    if (!size || Math.abs(transform[1] ?? 0) > size * 0.02) continue; // rotated text is not supported
    raw.push({
      str: it.str,
      x: transform[4] ?? 0,
      base: transform[5] ?? 0,
      w: it.width * scale,
      size,
      fontName: it.fontName ?? '',
    });
  }

  const merged: RawRun[] = []; // join neighbouring pieces on the same line into one editable run
  for (const run of raw) {
    const previous = merged[merged.length - 1];
    const gap = previous ? run.x - (previous.x + previous.w) : 0;
    if (
      previous &&
      Math.abs(run.base - previous.base) < previous.size * 0.25 &&
      gap < previous.size * 0.6 &&
      gap > -previous.size * 0.3
    ) {
      previous.str +=
        (gap > previous.size * 0.15 && !previous.str.endsWith(' ') && !run.str.startsWith(' ')
          ? ' '
          : '') + run.str;
      previous.w = run.x + run.w - previous.x;
      previous.size = Math.max(previous.size, run.size);
    } else {
      merged.push({ ...run });
    }
  }

  const width = viewport.width;
  const height = viewport.height;
  return merged.map((run, i) => ({
    key: `${pageNumber}:${i}:${run.str.slice(0, 12)}`,
    str: run.str.trim(),
    size: run.size / scale,
    x: (run.x - 1) / width,
    w: (run.w + 2) / width,
    y: (run.base - run.size * 0.95) / height,
    h: (run.size * 1.25) / height,
    by: run.base / height,
    ...styleOf(page, content, run.fontName),
  }));
}
