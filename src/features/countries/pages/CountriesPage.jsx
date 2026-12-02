import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { pillSelectClass } from '../../../components/FormField';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import { useCan } from '../../../hooks/usePermission';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { useListCountriesQuery } from '../api';
import CountryDrawer from '../components/CountryDrawer';

const PAGE_SIZE = 20;

export default function CountriesPage() {
  const { t, i18n } = useTranslation();
  const canWrite = useCan('countries:write');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(null);

  const params = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      ...(search ? { search } : {}),
      ...(isActive !== '' ? { isActive } : {}),
    }),
    [page, search, isActive],
  );
  const { data, error, isLoading, isFetching, refetch } = useListCountriesQuery(params);

  const columns = [
    {
      key: 'code',
      header: t('countries.columns.code'),
      render: (c) => <span className="ltr-text font-mono text-xs">{c.code}</span>,
    },
    { key: 'name', header: t('countries.columns.name') },
    {
      key: 'currencies',
      header: t('countries.columns.currencies'),
      render: (c) => (
        <div className="flex flex-wrap gap-1">
          {c.currencies.map((cur) => (
            <StatusBadge key={cur.currencyCode} tone={cur.isDefault ? 'success' : 'neutral'}>
              <span className="ltr-text">
                {cur.currencyCode}
                {cur.isDefault ? ' ★' : ''}
              </span>
            </StatusBadge>
          ))}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: t('countries.columns.status'),
      render: (c) => (
        <StatusBadge tone={c.isActive ? 'success' : 'neutral'}>
          {c.isActive ? t('common.active') : t('common.inactive')}
        </StatusBadge>
      ),
    },
    {
      key: 'updatedAt',
      header: t('countries.columns.updated'),
      render: (c) => (
        <span className="text-subtle">{formatDateTime(c.updatedAt, i18n.language)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('countries.title')}
        subtitle={t('countries.subtitle')}
        action={
          <Can permission="countries:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('countries.new')}
            </Button>
          </Can>
        }
      />

      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('countries.searchPlaceholder')}
      >
        <select
          aria-label={t('countries.status')}
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('common.all')}</option>
          <option value="true">{t('common.active')}</option>
          <option value="false">{t('common.inactive')}</option>
        </select>
      </ListToolbar>

      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(country) => setDrawer({ mode: 'edit', country })}
        emptyTitle={t('countries.empty.title')}
        emptyHint={t('countries.empty.hint')}
      />

      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}

      {drawer && (
        <CountryDrawer
          key={drawer.country ? drawer.country.id : 'new'}
          mode={drawer.mode}
          country={drawer.country}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
