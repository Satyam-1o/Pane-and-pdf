// Shared PDF generator for the Text → PDF writer. Both the live preview and
// the Export button use this, so what you see is what gets saved.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { parseText, wrapText } from '../lib/textPdf';

export type PageSize = 'A4' | 'A3' | 'Letter' | 'Legal';
export type Orientation = 'portrait' | 'landscape';

export const PAGE_SIZES: Record<PageSize, readonly [number, number]> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  Letter: [612, 792],
  Legal: [612, 1008],
};

export interface WriteLayout {
  text: string;
  size: PageSize;
  orientation: Orientation;
  margin: number;
  fontSize: number;
}

/** Page width and height in PDF points for the chosen paper settings. */
export function pageDimensions({
  size,
  orientation,
}: Pick<WriteLayout, 'size' | 'orientation'>): [number, number] {
  const [short, long] = PAGE_SIZES[size] ?? PAGE_SIZES.A4;
  return orientation === 'landscape' ? [long, short] : [short, long];
}

export async function createWritePdf(layout: WriteLayout): Promise<Blob> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [width, height] = pageDimensions(layout);
  const maxWidth = width - layout.margin * 2;
  let page = doc.addPage([width, height]);
  let y = height - layout.margin;

  for (const line of parseText(layout.text)) {
    if (!line.text) {
      y -= layout.fontSize * 0.8;
      continue;
    }
    const size =
      line.kind === 'h1'
        ? layout.fontSize * 1.9
        : line.kind === 'h2'
          ? layout.fontSize * 1.45
          : layout.fontSize;
    const font = line.kind === 'body' ? regular : bold;
    const indent = line.kind === 'bullet' ? 14 : 0;
    const rows = wrapText(line.text, maxWidth - indent, (value) =>
      font.widthOfTextAtSize(value, size),
    );
    const lineHeight = size * 1.45;

    for (const [index, row] of rows.entries()) {
      if (y - lineHeight < layout.margin) {
        page = doc.addPage([width, height]);
        y = height - layout.margin;
      }
      const prefix = line.kind === 'bullet' ? (index === 0 ? '• ' : '  ') : '';
      page.drawText(`${prefix}${row}`, {
        x: layout.margin,
        y: y - size,
        size,
        font,
        color: rgb(0.1, 0.12, 0.15),
      });
      y -= lineHeight;
    }
    y -= size * 0.35;
  }

  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
