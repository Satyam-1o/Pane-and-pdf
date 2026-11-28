import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import type { TextLine } from '../../lib/textPdf';
import { createDocx } from './writeDocx';

describe('createDocx', () => {
  it('packages valid Word XML with styles and numbering', async () => {
    const lines: TextLine[] = [
      { kind: 'h1', text: 'Title & notes' },
      { kind: 'bullet', text: 'One <two>' },
      { kind: 'body', text: 'Plain text' },
    ];
    const zip = await JSZip.loadAsync(await createDocx(lines));
    expect(Object.keys(zip.files)).toEqual(
      expect.arrayContaining([
        '[Content_Types].xml',
        '_rels/.rels',
        'word/document.xml',
        'word/styles.xml',
        'word/numbering.xml',
      ]),
    );
    const xml = await zip.file('word/document.xml')!.async('text');
    expect(xml).toContain('Heading1');
    expect(xml).toContain('w:numId w:val="1"');
    expect(xml).toContain('Title &amp; notes');
    expect(xml).toContain('One &lt;two&gt;');
  });
});
