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
import { useListLocationsQuery } from '../api';
import LocationDrawer from '../components/LocationDrawer';

export default function LocationsPage() {
  const { t } = useTranslation();
  const canWrite = useCan('locations:write');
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
  const { data, error, isLoading, isFetching, refetch } = useListLocationsQuery(params);

  const columns = [
    {
      key: 'code',
      header: t('locations.columns.code'),
      render: (l) => <span className="ltr-text font-mono text-xs">{l.code}</span>,
    },
    { key: 'name', header: t('locations.columns.name') },
    {
      key: 'country',
      header: t('locations.columns.country'),
      render: (l) => (countries.byId[l.countryId] ? countries.byId[l.countryId].name : ''),
    },
    {
      key: 'partner',
      header: t('locations.columns.partner'),
      render: (l) => (l.partner ? l.partner.name : ''),
    },
    { key: 'city', header: t('locations.columns.city') },
    {
      key: 'timezone',
      header: t('locations.columns.timezone'),
      render: (l) => <span className="ltr-text text-xs text-subtle">{l.timezone}</span>,
    },
    {
      key: 'isActive',
      header: t('locations.columns.status'),
      render: (l) => (
        <StatusBadge tone={l.isActive ? 'success' : 'neutral'}>
          {l.isActive ? t('common.active') : t('common.inactive')}
        </StatusBadge>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('locations.title')}
        subtitle={t('locations.subtitle')}
        action={
          <Can permission="locations:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('locations.new')}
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
        placeholder={t('locations.searchPlaceholder')}
        isActive={isActive}
        onIsActive={(v) => {
          setIsActive(v);
          setPage(1);
        }}
      >
        <select
          aria-label={t('locations.columns.country')}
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
        onRowClick={(location) => setDrawer({ mode: 'edit', location })}
        emptyTitle={t('locations.empty.title')}
        emptyHint={t('locations.empty.hint')}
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
        <LocationDrawer
          key={drawer.location ? drawer.location.id : 'new'}
          mode={drawer.mode}
          location={drawer.location}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
