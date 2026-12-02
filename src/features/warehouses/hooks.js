import { useMemo } from 'react';
import { useListWarehousesQuery } from './api';

export function useWarehouseOptions({ onlyActive = false } = {}) {
  const { data, isLoading } = useListWarehousesQuery({ page: 1, pageSize: 100 });
  return useMemo(() => {
    const items = (data ? data.items : []).filter((w) => !onlyActive || w.isActive);
    return {
      isLoading,
      items,
      byId: Object.fromEntries((data ? data.items : []).map((w) => [w.id, w])),
      options: items.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` })),
    };
  }, [data, isLoading, onlyActive]);
}
