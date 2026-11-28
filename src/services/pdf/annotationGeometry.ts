// Pure coordinate mapping for annotations: normalised top-left (displayed page)
// -> pdf-lib's bottom-left coordinate space. Kept separate from pdf-lib so it is testable.

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

const normalize = (rotation: number): number => ((rotation % 360) + 360) % 360;

export function mapPoint(
  u: number,
  v: number,
  width: number,
  height: number,
  rotation: number,
): Point {
  const r = normalize(rotation);
  if (r === 90) return { x: v * width, y: u * height };
  if (r === 180) return { x: width - u * width, y: v * height };
  if (r === 270) return { x: width - v * width, y: height - u * height };
  return { x: u * width, y: height - v * height };
}

export function displayedSize(
  width: number,
  height: number,
  rotation: number,
): { width: number; height: number } {
  return normalize(rotation) % 180 ? { width: height, height: width } : { width, height };
}

export function mapRect(
  box: { x: number; y: number; w: number; h: number },
  width: number,
  height: number,
  rotation: number,
): Rect {
  const a = mapPoint(box.x, box.y, width, height, rotation);
  const b = mapPoint(box.x + box.w, box.y + box.h, width, height, rotation);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}
