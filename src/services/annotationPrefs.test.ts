import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAllDocuments, getPref, setPref } from './storage/storageService';
import { loadAnnotations, saveAnnotations } from './annotationPrefs';
import type { AnnotationItem } from '../types/annotation';

const item: AnnotationItem = {
  id: 1,
  page: 0,
  type: 'rect',
  color: '#ff0000',
  x: 0.1,
  y: 0.2,
  w: 0.3,
  h: 0.4,
};

describe('annotation preferences', () => {
  beforeEach(async () => {
    vi.stubGlobal('navigator', {});
    await clearAllDocuments();
  });
  afterAll(() => vi.unstubAllGlobals());

  it('saves and loads a versioned store', async () => {
    await saveAnnotations('doc-1', [item]);
    expect(await loadAnnotations('doc-1')).toEqual([item]);
    expect(await getPref('annot:doc-1', null)).toEqual({ version: 1, items: [item] });
  });

  it('reads legacy unversioned arrays and drops malformed entries', async () => {
    await setPref('annot:legacy', [item, { id: 'bad', type: 'rect' }, null]);
    expect(await loadAnnotations('legacy')).toEqual([item]);
  });

  it('returns an empty list for missing or corrupt data', async () => {
    expect(await loadAnnotations('missing')).toEqual([]);
    await setPref('annot:broken', { version: 1, items: 'nope' });
    expect(await loadAnnotations('broken')).toEqual([]);
  });
});
