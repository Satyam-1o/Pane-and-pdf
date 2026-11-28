// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useTask } from './useTask';

describe('useTask', () => {
  it('returns the result, tracks progress, and clears busy state', async () => {
    const { result } = renderHook(() => useTask());
    let value: string | undefined;
    await act(async () => {
      value = await result.current.run(async (progress) => {
        progress(0.5);
        return 'done';
      });
    });
    expect(value).toBe('done');
    expect(result.current.progress).toBe(0.5);
    expect(result.current.busy).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('surfaces errors without rejecting and clears the previous error on retry', async () => {
    const { result } = renderHook(() => useTask());
    await act(async () => {
      await result.current.run(async () => {
        throw new Error('boom');
      });
    });
    expect(result.current.error).toBe('boom');
    expect(result.current.busy).toBe(false);

    await act(async () => {
      await result.current.run(async () => undefined);
    });
    expect(result.current.error).toBeNull();
  });
});
