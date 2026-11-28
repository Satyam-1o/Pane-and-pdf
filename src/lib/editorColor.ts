/** Convert a computed CSS colour into the 0..1 RGB tuple used by pdf-lib. */
export function parseColor(c: string): [number, number, number] {
  const values = c.match(/\d+/g) ?? [];
  return [
    Number(values[0] ?? 23) / 255,
    Number(values[1] ?? 43) / 255,
    Number(values[2] ?? 77) / 255,
  ];
}
