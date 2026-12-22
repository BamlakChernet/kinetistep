import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../api/client';

const usePolling = (fetcher, deps = [], intervalMs = 5000, enabled = true) => {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetcherRef  = useRef(fetcher);
  fetcherRef.current = fetcher;

  const seqRef      = useRef(0);
  const inFlightRef = useRef(false);
  const timerRef    = useRef(null);
  const hasDataRef  = useRef(false);

  const run = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const seq = ++seqRef.current;

    if (!hasDataRef.current) setLoading(true);

    try {
      const result = await fetcherRef.current();
      if (seq !== seqRef.current) return;
      hasDataRef.current = true;
      setData(result);
      setError(null);
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError(toApiError(err));
    } finally {
      if (seq === seqRef.current) {
        setLoading(false);
        inFlightRef.current = false;
      }
    }

  }, deps);

  useEffect(() => {
    if (!enabled) return;

    run();
    timerRef.current = setInterval(run, intervalMs);

    return () => {
      clearInterval(timerRef.current);
      timerRef.current = null;

      seqRef.current++;
      inFlightRef.current = false;
    };
  }, [run, intervalMs, enabled]);

  return {
    data,
    loading,
    error,
    empty: error?.kind === 'not_found',
    refetch: run,
  };
};

export default usePolling;
