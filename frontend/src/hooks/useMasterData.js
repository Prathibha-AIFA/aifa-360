import { useState, useEffect } from 'react';
import { fetchMultipleMasterData } from '../utils/masterDataApi';

/**
 * React hook to fetch master data for one or more categories.
 *
 * @param {string[]} categoryCodes - Category codes to fetch, e.g. ['DEPARTMENT','DESIGNATION']
 * @returns {{ data: Object, loading: boolean, error: string|null }}
 *   data is a map of categoryCode -> string[]  (e.g. { DEPARTMENT: ['Engineering', ...] })
 *
 * Usage:
 *   const { data, loading } = useMasterData(['DEPARTMENT', 'DESIGNATION']);
 *   const departments = data.DEPARTMENT || [];
 */
export function useMasterData(categoryCodes) {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!categoryCodes || categoryCodes.length === 0) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchMultipleMasterData(categoryCodes);
        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load master data:', err);
          setError('Failed to load dropdown data');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(categoryCodes)]);

  return { data, loading, error };
}
