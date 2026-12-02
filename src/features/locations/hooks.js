import { useMemo } from 'react';
import { useListLocationsQuery } from './api';

export function useLocationOptions() {
  const { data, isLoading } = useListLocationsQuery({ page: 1, pageSize: 100 });
  return useMemo(() => {
    const items = data ? data.items : [];
    return { isLoading, items, byId: Object.fromEntries(items.map((l) => [l.id, l])) };
  }, [data, isLoading]);
}
