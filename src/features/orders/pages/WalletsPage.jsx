import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import { useListWalletsQuery } from '../api';
import { currencyExponent } from '../orderStatus';

export default function WalletsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim());
  const countries = useCountryOptions();
  const params = useMemo(() => ({ page, pageSize: 20, ...(q ? { q } : {}) }), [page, q]);
  const { data, error, isLoading, isFetching, refetch } = useListWalletsQuery(params);

  const columns = [
    {
      key: 'customer',
      header: t('wallets.columns.customer'),
      render: (w) => <span className="ltr-text">{w.customerEmail}</span>,
    },
    {
      key: 'balance',
      header: t('wallets.columns.balance'),
      render: (w) => (
        <span className="ltr-text font-mono text-xs">
          {formatPrice(
            w.balanceMinor,
            currencyExponent(countries.items, w.currencyCode),
            w.currencyCode,
          )}
        </span>
      ),
    },
    {
      key: 'updated',
      header: t('wallets.columns.updated'),
      render: (w) => formatDateTime(w.updatedAt, i18n.language),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t('wallets.title')} subtitle={t('wallets.subtitle')} />
      <ListToolbar
        search={search}
        onSearch={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder={t('wallets.searchPlaceholder')}
      />
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(w) => navigate(`/admin/wallets/${w.id}`)}
        emptyTitle={t('wallets.empty.title')}
        emptyHint={t('wallets.empty.hint')}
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
