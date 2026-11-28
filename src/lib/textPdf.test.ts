import { describe, expect, it } from 'vitest';
import { parseText, wrapText } from './textPdf';

describe('parseText', () => {
  it('recognises headings, bullets, blank lines and paragraphs', () => {
    expect(parseText('# Title\r\n## Section\r\n\r\nBody line\r\n- one\r\n* two')).toEqual([
      { kind: 'h1', text: 'Title' },
      { kind: 'h2', text: 'Section' },
      { kind: 'body', text: '' },
      { kind: 'body', text: 'Body line' },
      { kind: 'bullet', text: 'one' },
      { kind: 'bullet', text: 'two' },
    ]);
  });
});

describe('wrapText', () => {
  const measure = (value: string) => value.length;

  it('wraps on word boundaries', () => {
    expect(wrapText('one two three', 8, measure)).toEqual(['one two', 'three']);
  });

  it('keeps empty lines and splits words that are too long', () => {
    expect(wrapText('', 10, measure)).toEqual(['']);
    expect(wrapText('abcdefghij', 4, measure)).toEqual(['abcd', 'efgh', 'ij']);
  });
});
