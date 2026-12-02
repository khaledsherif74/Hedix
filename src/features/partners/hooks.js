import { useMemo } from 'react';
import { useListPartnersQuery } from './api';

export function usePartnerOptions() {
  const { data, isLoading } = useListPartnersQuery({ page: 1, pageSize: 100 });
  return useMemo(() => {
    const items = data ? data.items : [];
    return { isLoading, items, byId: Object.fromEntries(items.map((p) => [p.id, p])) };
  }, [data, isLoading]);
}
