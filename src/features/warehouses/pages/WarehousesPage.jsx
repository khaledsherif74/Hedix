import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { pillSelectClass } from '../../../components/FormField';
import { useCan } from '../../../hooks/usePermission';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useCountryOptions } from '../../countries/hooks';
import { useListWarehousesQuery } from '../api';
import WarehouseDrawer from '../components/WarehouseDrawer';

export default function WarehousesPage() {
  const { t } = useTranslation();
  const canWrite = useCan('inventory:write');
  const countries = useCountryOptions();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [isActive, setIsActive] = useState('');
  const [countryId, setCountryId] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(null);

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(search ? { search } : {}),
      ...(isActive !== '' ? { isActive } : {}),
      ...(countryId ? { countryId } : {}),
    }),
    [page, search, isActive, countryId],
  );
  const { data, error, isLoading, isFetching, refetch } = useListWarehousesQuery(params);

  const columns = [
    {
      key: 'code',
      header: t('warehouses.columns.code'),
      render: (w) => <span className="ltr-text font-mono text-xs">{w.code}</span>,
    },
    { key: 'name', header: t('warehouses.columns.name') },
    {
      key: 'country',
      header: t('warehouses.columns.country'),
      render: (w) => (countries.byId[w.countryId] ? countries.byId[w.countryId].name : ''),
    },
    {
      key: 'address',
      header: t('warehouses.columns.address'),
      render: (w) => <span className="text-subtle">{w.address || ''}</span>,
    },
    {
      key: 'isActive',
      header: t('warehouses.columns.status'),
      render: (w) => (
        <StatusBadge tone={w.isActive ? 'success' : 'neutral'}>
          {w.isActive ? t('common.active') : t('common.inactive')}
        </StatusBadge>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('warehouses.title')}
        subtitle={t('warehouses.subtitle')}
        action={
          <Can permission="inventory:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('warehouses.new')}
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
        placeholder={t('warehouses.searchPlaceholder')}
        isActive={isActive}
        onIsActive={(v) => {
          setIsActive(v);
          setPage(1);
        }}
      >
        <select
          aria-label={t('warehouses.columns.country')}
          value={countryId}
          onChange={(e) => {
            setCountryId(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('common.allCountries')}</option>
          {countries.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(warehouse) => setDrawer({ mode: 'edit', warehouse })}
        emptyTitle={t('warehouses.empty.title')}
        emptyHint={t('warehouses.empty.hint')}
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
        <WarehouseDrawer
          key={drawer.warehouse ? drawer.warehouse.id : 'new'}
          mode={drawer.mode}
          warehouse={drawer.warehouse}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
