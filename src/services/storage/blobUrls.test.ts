import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createUrl, revokeAll, revokeOwner, revokeUrl } from './blobUrls';

describe('blobUrls', () => {
  let counter: number;
  let revoke: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    counter = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:mock-${++counter}`);
    revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    revokeAll();
    revoke.mockClear();
  });

  it('revokes only the URLs owned by the given owner', () => {
    const a = createUrl(new Blob(['a']), 'viewer');
    const b = createUrl(new Blob(['b']), 'viewer');
    const c = createUrl(new Blob(['c']), 'download');
    revokeOwner('viewer');
    expect(revoke).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenCalledWith(a);
    expect(revoke).toHaveBeenCalledWith(b);
    expect(revoke).not.toHaveBeenCalledWith(c);
    revokeOwner('viewer'); // idempotent
    expect(revoke).toHaveBeenCalledTimes(2);
  });

  it('revokes a single URL regardless of which owner registered it', () => {
    const url = createUrl(new Blob(['x']), 'images-to-pdf');
    revokeUrl(url);
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith(url);
    revokeOwner('images-to-pdf');
    expect(revoke).toHaveBeenCalledTimes(1);
  });

  it('revokes everything on revokeAll', () => {
    createUrl(new Blob(['a']), 'a');
    createUrl(new Blob(['b']), 'b');
    revokeAll();
    expect(revoke).toHaveBeenCalledTimes(2);
    revokeAll();
    expect(revoke).toHaveBeenCalledTimes(2);
  });
});
