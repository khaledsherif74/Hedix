import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import { pillSelectClass } from '../../../components/FormField';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { useCan } from '../../../hooks/usePermission';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useLocationOptions } from '../../locations/hooks';
import { useListMachinesQuery } from '../api';
import MachineDrawer from '../components/MachineDrawer';
import { CONNECTIVITY, CONNECTIVITY_TONE, MACHINE_STATUSES, STATUS_TONE } from '../machineRules';

export default function MachinesPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const canWrite = useCan('machines:write');
  const locations = useLocationOptions();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [status, setStatus] = useState('');
  const [connectivity, setConnectivity] = useState('');
  const [locationId, setLocationId] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
      ...(connectivity ? { connectivity } : {}),
      ...(locationId ? { locationId } : {}),
    }),
    [page, search, status, connectivity, locationId],
  );
  const { data, error, isLoading, isFetching, refetch } = useListMachinesQuery(params);
  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const columns = [
    {
      key: 'code',
      header: t('machines.columns.code'),
      render: (m) => <span className="ltr-text font-mono text-xs">{m.code}</span>,
    },
    { key: 'name', header: t('machines.columns.name') },
    {
      key: 'location',
      header: t('machines.columns.location'),
      render: (m) => (m.location ? m.location.name : ''),
    },
    {
      key: 'status',
      header: t('machines.columns.status'),
      render: (m) => (
        <StatusBadge tone={STATUS_TONE[m.status]}>{t(`machines.status.${m.status}`)}</StatusBadge>
      ),
    },
    {
      key: 'connectivity',
      header: t('machines.columns.connectivity'),
      render: (m) => (
        <span title={m.lastHeartbeatAt ? formatDateTime(m.lastHeartbeatAt, i18n.language) : ''}>
          <StatusBadge tone={CONNECTIVITY_TONE[m.connectivity]}>
            {t(`machines.connectivity.${m.connectivity}`)}
          </StatusBadge>
        </span>
      ),
    },
    {
      key: 'slots',
      header: t('machines.columns.slots'),
      render: (m) => <span className="ltr-text">{m.slotCount ?? ''}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('machines.title')}
        subtitle={t('machines.subtitle')}
        action={
          <Can permission="machines:write">
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} aria-hidden="true" />
              {t('machines.new')}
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
        placeholder={t('machines.searchPlaceholder')}
      >
        <select
          aria-label={t('machines.columns.status')}
          value={status}
          onChange={reset(setStatus)}
          className={pillSelectClass}
        >
          <option value="">{t('machines.filters.allStatuses')}</option>
          {MACHINE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`machines.status.${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('machines.columns.connectivity')}
          value={connectivity}
          onChange={reset(setConnectivity)}
          className={pillSelectClass}
        >
          <option value="">{t('machines.filters.allConnectivity')}</option>
          {CONNECTIVITY.map((c) => (
            <option key={c} value={c}>
              {t(`machines.connectivity.${c}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('machines.columns.location')}
          value={locationId}
          onChange={reset(setLocationId)}
          className={pillSelectClass}
        >
          <option value="">{t('machines.filters.allLocations')}</option>
          {locations.items.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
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
        onRowClick={(m) => navigate(`/admin/machines/${m.id}`)}
        emptyTitle={t('machines.empty.title')}
        emptyHint={t('machines.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      {creating && (
        <MachineDrawer
          mode="create"
          canWrite={canWrite}
          onClose={() => setCreating(false)}
          onCreated={(m) => navigate(`/admin/machines/${m.id}`)}
        />
      )}
    </div>
  );
}
