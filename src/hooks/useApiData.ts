import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

export function useApiData<T>(path: string, initial: T) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api<T>(path));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load data.');
    } finally {
      setLoading(false);
    }
  }, [path]);
  // The async callback owns all state transitions; this effect only starts the request.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => void reload(), [reload]);
  return { data, setData, loading, error, reload };
}
