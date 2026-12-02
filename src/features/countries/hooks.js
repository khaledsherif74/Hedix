import { useMemo } from 'react';
import { useListCountriesQuery } from './api';

export function useCountryOptions() {
  const { data, isLoading } = useListCountriesQuery({ page: 1, pageSize: 100 });
  return useMemo(() => {
    const items = data ? data.items : [];
    return {
      isLoading,
      items,
      options: items.map((c) => ({ value: c.id, label: `${c.name} (${c.code})` })),
      byId: Object.fromEntries(items.map((c) => [c.id, c])),
    };
  }, [data, isLoading]);
}

export function useMarkets() {
  const countries = useCountryOptions();
  return useMemo(
    () =>
      countries.items.flatMap((c) =>
        (c.currencies || []).map((cur) => ({
          key: `${c.id}:${cur.currencyCode}`,
          countryId: c.id,
          currencyCode: cur.currencyCode,
          exponent: cur.minorUnitExponent,
          label: `${c.name} · ${cur.currencyCode}`,
        })),
      ),
    [countries.items],
  );
}
