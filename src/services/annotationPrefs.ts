// Saved editable annotations: current shape is { version: 1, items }, with a
// reader for the unversioned arrays written by older versions of the app.
import type { AnnotationItem, AnnotationStore } from '../types/annotation';
import { getPref, setPref } from './storage/storageService';

const keyFor = (id: string) => `annot:${id}`;
const TYPES = new Set<AnnotationItem['type']>(['text', 'edit', 'highlight', 'rect', 'ink']);

export async function loadAnnotations(id: string): Promise<AnnotationItem[]> {
  const raw = await getPref<unknown>(keyFor(id), []);
  const items = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && (raw as AnnotationStore).version === 1
      ? (raw as AnnotationStore).items
      : [];
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item): item is AnnotationItem =>
      !!item &&
      typeof item === 'object' &&
      typeof item.id === 'number' &&
      typeof item.page === 'number' &&
      TYPES.has(item.type as AnnotationItem['type']),
  );
}

export async function saveAnnotations(id: string, items: AnnotationItem[]): Promise<void> {
  const store: AnnotationStore = { version: 1, items };
  await setPref(keyFor(id), store);
}
