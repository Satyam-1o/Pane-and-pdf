import { describe, expect, it } from 'vitest';
import { sampleBoxColors, toHex } from './canvasSample';

type RGB = [number, number, number];

function fakeCanvas(
  width: number,
  height: number,
  colorAt: (x: number, y: number) => RGB,
): HTMLCanvasElement {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = colorAt(x, y);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return {
    width,
    height,
    style: { width: `${width}px` },
    getContext: () => ({
      getImageData: (x: number, y: number, w: number, h: number) => {
        const region = new Uint8ClampedArray(w * h * 4);
        for (let row = 0; row < h; row++) {
          for (let col = 0; col < w; col++) {
            const from = ((y + row) * width + x + col) * 4;
            region.set(data.subarray(from, from + 4), (row * w + col) * 4);
          }
        }
        return { data: region, width: w, height: h };
      },
    }),
  } as unknown as HTMLCanvasElement;
}

describe('sampleBoxColors', () => {
  it('finds the background on the border and the most different inner pixel as text', () => {
    const canvas = fakeCanvas(12, 12, (x, y) =>
      x >= 4 && x <= 7 && y >= 4 && y <= 7 ? [0, 0, 0] : [255, 255, 255],
    );
    expect(sampleBoxColors(canvas, { x: 2, y: 2, w: 8, h: 8 })).toEqual({
      bg: '#ffffff',
      fg: '#000000',
    });
  });

  it('falls back to dark text on a uniform light background', () => {
    const canvas = fakeCanvas(12, 12, () => [238, 238, 238]);
    expect(sampleBoxColors(canvas, { x: 2, y: 2, w: 8, h: 8 })).toEqual({
      bg: '#eeeeee',
      fg: '#111827',
    });
  });

  it('falls back when the box is too small or the canvas has no 2D context', () => {
    const canvas = fakeCanvas(12, 12, () => [255, 255, 255]);
    expect(sampleBoxColors(canvas, { x: 0, y: 0, w: 1, h: 1 })).toEqual({
      bg: '#ffffff',
      fg: '#111827',
    });
    expect(
      sampleBoxColors({ width: 10, height: 10 } as HTMLCanvasElement, { x: 0, y: 0, w: 5, h: 5 }),
    ).toEqual({
      bg: '#ffffff',
      fg: '#111827',
    });
  });
});

describe('toHex', () => {
  it('pads single-digit channels', () => {
    expect(toHex([1, 16, 255])).toBe('#0110ff');
  });
});
