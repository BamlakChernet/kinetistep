import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../api/client';

const useApi = (fetcher, deps = []) => {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const seqRef     = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      if (seq !== seqRef.current) return;
      setData(result);
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError(toApiError(err));
      setData(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }

  }, deps);

  useEffect(() => { run(); }, [run]);

  return { data, loading, error, empty: error?.kind === 'not_found', refetch: run };
};

export default useApi;
