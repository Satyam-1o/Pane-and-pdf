import { describe, expect, it } from 'vitest';
import { baseName, errMsg, formatBytes, pdfName } from './format';

describe('formatBytes', () => {
  it('keeps small sizes in bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
  });

  it('scales to KB, MB and GB with sensible precision', () => {
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(10 * 1048576)).toBe('10 MB');
    expect(formatBytes(2 * 1073741824)).toBe('2.0 GB');
  });
});

describe('name helpers', () => {
  it('strips only the final extension', () => {
    expect(baseName('report.final.pdf')).toBe('report.final');
    expect(baseName('no-extension')).toBe('no-extension');
    expect(pdfName('scan.PNG')).toBe('scan.pdf');
  });
});

describe('errMsg', () => {
  it('prefers Error.message', () => {
    expect(errMsg(new Error('bad file'))).toBe('bad file');
    expect(errMsg('oops')).toBe('Something went wrong.');
  });
});
