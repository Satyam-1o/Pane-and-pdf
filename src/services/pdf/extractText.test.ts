import { describe, expect, it } from 'vitest';
import { buildTextRows } from './extractText';

const item = (str: string, x: number, y: number, width: number) => ({
  str,
  transform: [1, 0, 0, 12, x, y],
  width,
});

describe('buildTextRows', () => {
  it('joins fragments on the same line and orders rows top to bottom', () => {
    expect(
      buildTextRows([
        item('Hello', 10, 100, 30),
        item('world', 45, 100, 32),
        item('Second', 10, 80, 40),
        { str: ' ', transform: [1, 0, 0, 12, 0, 0], width: 2 },
      ]).map((row) => row.text),
    ).toEqual(['Hello world', 'Second']);
  });

  it('does not insert a space for adjacent characters', () => {
    expect(buildTextRows([item('A', 10, 50, 6), item('B', 16, 50, 6)])[0]!.text).toBe('AB');
  });
});
