import { describe, expect, it } from 'vitest';
import { parseRanges } from './pageRanges';

describe('parseRanges', () => {
  it('parses single pages and ranges into zero-based indices', () => {
    expect(parseRanges('1-3, 5, 8-9', 10)).toEqual([[0, 1, 2], [4], [7, 8]]);
  });

  it('accepts whitespace around separators', () => {
    expect(parseRanges(' 2 , 4 - 5 ', 5)).toEqual([[1], [3, 4]]);
  });

  it('rejects malformed parts, out-of-bounds pages and empty input', () => {
    expect(() => parseRanges('1-', 5)).toThrow(/not a valid page or range/);
    expect(() => parseRanges('a', 5)).toThrow(/not a valid page or range/);
    expect(() => parseRanges('3-1', 5)).toThrow(/outside 1–5/);
    expect(() => parseRanges('6', 5)).toThrow(/outside 1–5/);
    expect(() => parseRanges('0', 5)).toThrow(/outside 1–5/);
    expect(() => parseRanges(' , ', 5)).toThrow(/Enter at least one page/);
  });
});
