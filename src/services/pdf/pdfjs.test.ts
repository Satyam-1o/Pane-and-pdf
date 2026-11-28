import { describe, expect, it } from 'vitest';
import { toPdfError } from './pdfjs';

describe('toPdfError', () => {
  it('gives readable messages for known PDF.js errors', () => {
    const password = Object.assign(new Error('protected'), { name: 'PasswordException' });
    expect(toPdfError(password).message).toMatch(/password protected/i);

    for (const name of ['InvalidPDFException', 'MissingPDFException', 'FormatError']) {
      const e = Object.assign(new Error('bad'), { name });
      expect(toPdfError(e).message).toMatch(/corrupted or not a valid PDF/);
    }
  });

  it('passes through other errors and wraps non-errors', () => {
    const e = new Error('network');
    expect(toPdfError(e)).toBe(e);
    expect(toPdfError('weird').message).toBe('weird');
  });
});
