// Read a .docx (a ZIP of OOXML) into the same line model used by the PDF writer.
import JSZip from 'jszip';
import type { TextLine } from '../../lib/textPdf';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const BULLET = /^[•●◦▪\-–—]\s+/;

function paragraphText(paragraph: Element): string {
  const parts: string[] = [];
  for (const node of Array.from(paragraph.getElementsByTagNameNS(W, '*'))) {
    if (node.localName === 't') parts.push(node.textContent ?? '');
    else if (node.localName === 'tab' || node.localName === 'br') parts.push(' ');
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}

function paragraphKind(paragraph: Element, text: string): TextLine['kind'] {
  const style = paragraph.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttributeNS(W, 'val') ?? '';
  const heading = /heading\s*([12])/i.exec(style) ?? /^([12])$/.exec(style);
  if (heading) return heading[1] === '1' ? 'h1' : 'h2';
  if (paragraph.getElementsByTagNameNS(W, 'numPr').length || BULLET.test(text)) return 'bullet';
  return 'body';
}

/** Extract paragraphs, heading levels and list items from a Word document. */
export async function parseDocx(file: Blob): Promise<TextLine[]> {
  const zip = await JSZip.loadAsync(file);
  const xml = await zip.file('word/document.xml')?.async('text');
  if (!xml) throw new Error('This DOCX file has no readable document body.');

  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) {
    throw new Error('This DOCX file has a damaged document body.');
  }

  const lines: TextLine[] = [];
  for (const paragraph of Array.from(doc.getElementsByTagNameNS(W, 'p'))) {
    let text = paragraphText(paragraph);
    const kind = paragraphKind(paragraph, text);
    if (kind === 'bullet') text = text.replace(BULLET, '');
    if (!text) {
      // Keep at most one blank line so paragraph spacing stays readable.
      if (lines.length && lines[lines.length - 1]!.text) lines.push({ kind: 'body', text: '' });
      continue;
    }
    lines.push({ kind, text });
  }
  while (lines.length && !lines[lines.length - 1]!.text) lines.pop();
  return lines;
}
