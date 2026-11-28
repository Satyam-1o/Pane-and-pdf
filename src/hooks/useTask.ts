import { useCallback, useState } from 'react';

export interface TaskState {
  busy: boolean;
  progress: number;
  error: string | null;
  setError: (message: string | null) => void;
  /** Wraps a long operation with busy/progress/error state: run(async (setProgress) => result). */
  run: <T>(fn: (setProgress: (value: number) => void) => Promise<T>) => Promise<T | undefined>;
}

export function useTask(): TaskState {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async <T>(fn: (setProgress: (value: number) => void) => Promise<T>) => {
    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      return await fn(setProgress);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, progress, error, run, setError };
}
