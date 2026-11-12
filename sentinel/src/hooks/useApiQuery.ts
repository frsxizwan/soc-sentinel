import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/state/AppContext';

export interface QueryState<T> {
  status: 'loading' | 'success' | 'error';
  data: T | undefined;
  error: string | null;
  refetch: () => void;
}

/**
 * Minimal data-fetching hook: loading / success / error with refetch.
 * Refetches when `deps` change or the global refresh key is bumped.
 * (TanStack Query would be the natural upgrade once a real backend exists.)
 */
export function useApiQuery<T>(fetcher: () => Promise<T>, deps: readonly unknown[]): QueryState<T> {
  const { refreshKey } = useApp();
  const [state, setState] = useState<Omit<QueryState<T>, 'refetch'>>({ status: 'loading', data: undefined, error: null });
  const [attempt, setAttempt] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading', data: undefined, error: null });
    fetcherRef
      .current()
      .then((data) => alive && setState({ status: 'success', data, error: null }))
      .catch((e: Error) => alive && setState({ status: 'error', data: undefined, error: e.message || 'Request failed' }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, refreshKey, attempt]);

  const refetch = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refetch };
}
