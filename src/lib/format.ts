export function formatBytes(n = 0): string {
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = n;
  let i = -1;
  do {
    value /= 1024;
    i++;
  } while (value >= 1024 && i < units.length - 1);
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[i]}`;
}

export const baseName = (name = ''): string => name.replace(/\.[^.]+$/, '');
export const pdfName = (name: string): string => `${baseName(name)}.pdf`;
export const formatDate = (ts: number): string =>
  new Date(ts).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const errMsg = (e: unknown): string =>
  e instanceof Error ? e.message : 'Something went wrong.';
