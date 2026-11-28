import { describe, expect, it } from 'vitest';
import { displayedSize, mapPoint, mapRect } from './annotationGeometry';

const W = 200;
const H = 100;

describe('mapPoint', () => {
  it('maps normalised display coordinates into PDF bottom-left coordinates', () => {
    expect(mapPoint(0.25, 0.25, W, H, 0)).toEqual({ x: 50, y: 75 });
    expect(mapPoint(0.25, 0.25, W, H, 90)).toEqual({ x: 50, y: 25 });
    expect(mapPoint(0.25, 0.25, W, H, 180)).toEqual({ x: 150, y: 25 });
    expect(mapPoint(0.25, 0.25, W, H, 270)).toEqual({ x: 150, y: 75 });
  });

  it('normalises negative and large rotation values', () => {
    expect(mapPoint(0.25, 0.25, W, H, -90)).toEqual(mapPoint(0.25, 0.25, W, H, 270));
    expect(mapPoint(0.25, 0.25, W, H, 450)).toEqual(mapPoint(0.25, 0.25, W, H, 90));
  });
});

describe('displayedSize', () => {
  it('swaps width and height for quarter-turn rotations', () => {
    expect(displayedSize(W, H, 0)).toEqual({ width: W, height: H });
    expect(displayedSize(W, H, 90)).toEqual({ width: H, height: W });
    expect(displayedSize(W, H, 180)).toEqual({ width: W, height: H });
    expect(displayedSize(W, H, 270)).toEqual({ width: H, height: W });
  });
});

describe('mapRect', () => {
  const box = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };

  it('keeps the rectangle axis-aligned at every rotation', () => {
    const close = (n: number) => expect.closeTo(n, 10);
    expect(mapRect(box, W, H, 0)).toEqual({
      x: close(20),
      y: close(40),
      width: close(60),
      height: close(40),
    });
    expect(mapRect(box, W, H, 90)).toEqual({
      x: close(40),
      y: close(10),
      width: close(80),
      height: close(30),
    });
    expect(mapRect(box, W, H, 180)).toEqual({
      x: close(120),
      y: close(20),
      width: close(60),
      height: close(40),
    });
    expect(mapRect(box, W, H, 270)).toEqual({
      x: close(80),
      y: close(60),
      width: close(80),
      height: close(30),
    });
  });
});
