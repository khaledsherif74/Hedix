import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import Pagination from '../../../components/Pagination';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import { currencyExponent } from '../../orders/orderStatus';
import { useGetPriceChangesQuery } from '../api';

export default function ChangesTab() {
  const { t, i18n } = useTranslation();
  const countries = useCountryOptions();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [page, setPage] = useState(1);
  const { data, error, isLoading, isFetching, refetch } = useGetPriceChangesQuery({
    page,
    pageSize: 50,
    ...(search ? { search } : {}),
  });
  const money = (v, cur) =>
    v === null ? '—' : formatPrice(v, currencyExponent(countries.items, cur), cur);
  const fromTo = (a, b, cur) => (a === b ? money(b, cur) : `${money(a, cur)} → ${money(b, cur)}`);
  const when = (d) =>
    new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(d));

  const columns = [
    { key: 'time', header: t('pricing.changes.when'), render: (r) => when(r.createdAt) },
    {
      key: 'product',
      header: t('pricing.columns.product'),
      render: (r) => (
        <div>
          <p className="font-medium">{r.productName}</p>
          <p className="ltr-text font-mono text-xs text-subtle">{r.sku}</p>
        </div>
      ),
    },
    {
      key: 'price',
      header: t('pricing.columns.price'),
      render: (r) => (
        <span className="ltr-text whitespace-nowrap font-mono">
          {fromTo(r.oldPriceMinor, r.newPriceMinor, r.currencyCode)}
        </span>
      ),
    },
    {
      key: 'cost',
      header: t('pricing.columns.cost'),
      render: (r) => (
        <span className="ltr-text whitespace-nowrap font-mono">
          {fromTo(r.oldCostMinor, r.newCostMinor, r.currencyCode)}
        </span>
      ),
    },
    {
      key: 'source',
      header: t('pricing.changes.source'),
      render: (r) => t(`pricing.changes.sources.${r.source}`),
    },
    { key: 'who', header: t('pricing.changes.who'), render: (r) => r.actorName || '—' },
  ];

  return (
    <div className="space-y-4">
      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('pricing.searchPlaceholder')}
      />
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        emptyTitle={t('pricing.changes.empty')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
    </div>
  );
}
