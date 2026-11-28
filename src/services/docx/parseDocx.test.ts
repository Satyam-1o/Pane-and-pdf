// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import type { TextLine } from '../../lib/textPdf';
import { parseDocx } from './parseDocx';
import { createDocx } from './writeDocx';

const lines: TextLine[] = [
  { kind: 'h1', text: 'Title' },
  { kind: 'body', text: 'A paragraph with & symbols.' },
  { kind: 'h2', text: 'Section' },
  { kind: 'bullet', text: 'First item' },
  { kind: 'body', text: '' },
  { kind: 'body', text: 'Last line' },
];

describe('parseDocx', () => {
  it('recovers headings, paragraphs, bullets and blank lines', async () => {
    expect(await parseDocx(await createDocx(lines))).toEqual(lines);
  });

  it('reports a DOCX without a document body', async () => {
    const zip = new JSZip();
    zip.file('hello.txt', 'not a document');
    const blob = await zip.generateAsync({ type: 'blob' });
    await expect(parseDocx(blob)).rejects.toThrow(/no readable document body/i);
  });
});
