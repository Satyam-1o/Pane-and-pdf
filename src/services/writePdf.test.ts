import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createWritePdf, pageDimensions, type WriteLayout } from './writePdf';

const layout: WriteLayout = {
  text: '# Title\n\n## Heading\n\nA paragraph.\n- one\n- two',
  size: 'A4',
  orientation: 'portrait',
  margin: 54,
  fontSize: 12,
};

describe('createWritePdf', () => {
  it('creates a PDF whose pages use the chosen dimensions', async () => {
    const blob = await createWritePdf(layout);
    const doc = await PDFDocument.load(await blob.arrayBuffer());
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getWidth()).toBeCloseTo(595.28);
    expect(doc.getPage(0).getHeight()).toBeCloseTo(841.89);

    const landscape = await createWritePdf({ ...layout, orientation: 'landscape' });
    const wide = await PDFDocument.load(await landscape.arrayBuffer());
    expect(wide.getPage(0).getWidth()).toBeCloseTo(841.89);
    expect(wide.getPage(0).getHeight()).toBeCloseTo(595.28);
  });

  it('paginates long text', async () => {
    const long = Array.from({ length: 120 }, (_, i) => `Line ${i + 1} with some words.`).join('\n');
    const blob = await createWritePdf({ ...layout, text: long });
    const doc = await PDFDocument.load(await blob.arrayBuffer());
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });
});

describe('pageDimensions', () => {
  it('swaps width and height for landscape pages', () => {
    expect(pageDimensions(layout)).toEqual([595.28, 841.89]);
    expect(pageDimensions({ ...layout, orientation: 'landscape' })).toEqual([841.89, 595.28]);
  });
});
