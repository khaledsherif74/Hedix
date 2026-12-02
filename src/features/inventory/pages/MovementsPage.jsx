import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import { inputClass, pillSelectClass } from '../../../components/FormField';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useListMovementsQuery } from '../api';
import { MOVEMENT_TYPES, buildMovementParams } from '../inventoryForm';

export default function MovementsPage() {
  const { t, i18n } = useTranslation();
  const warehouses = useWarehouseOptions();
  const [filters, setFilters] = useState({ type: '', warehouseId: '', from: '', to: '' });
  const [batchInput, setBatchInput] = useState('');
  const batchRef = useDebouncedValue(batchInput);
  const [page, setPage] = useState(1);
  const params = useMemo(
    () => buildMovementParams({ page, ...filters, batchRef }),
    [page, filters, batchRef],
  );
  const { data, error, isLoading, isFetching, refetch } = useListMovementsQuery(params);
  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };
  const wh = (id) => (id && warehouses.byId[id] ? warehouses.byId[id].name : '');

  const columns = [
    {
      key: 'createdAt',
      header: t('inventory.movements.columns.time'),
      render: (m) => (
        <span className="text-subtle">{formatDateTime(m.createdAt, i18n.language)}</span>
      ),
    },
    {
      key: 'unit',
      header: t('inventory.movements.columns.unit'),
      render: (m) => <span className="ltr-text font-mono text-xs">{m.unitCode}</span>,
    },
    {
      key: 'type',
      header: t('inventory.movements.columns.type'),
      render: (m) => t(`inventory.types.${m.type}`),
    },
    {
      key: 'change',
      header: t('inventory.movements.columns.change'),
      render: (m) => (
        <span className="text-xs text-subtle">
          {m.fromStatus ? `${t(`inventory.statuses.${m.fromStatus}`)} → ` : ''}
          {t(`inventory.statuses.${m.toStatus}`)}
          {m.toWarehouseId
            ? ` · ${wh(m.fromWarehouseId) ? `${wh(m.fromWarehouseId)} → ` : ''}${wh(m.toWarehouseId)}`
            : ''}
        </span>
      ),
    },
    {
      key: 'reason',
      header: t('inventory.movements.columns.reason'),
      render: (m) => m.reason || '',
    },
    {
      key: 'actor',
      header: t('inventory.movements.columns.actor'),
      render: (m) => (
        <span className="ltr-text font-mono text-xs">
          {m.actorUserId ? m.actorUserId.slice(0, 8) : ''}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('inventory.movements.title')}
        subtitle={t('inventory.movements.subtitle')}
      />
      <div className="flex flex-wrap gap-3">
        <select
          aria-label={t('inventory.movements.filters.type')}
          value={filters.type}
          onChange={setFilter('type')}
          className={pillSelectClass}
        >
          <option value="">{t('inventory.movements.filters.allTypes')}</option>
          {MOVEMENT_TYPES.map((m) => (
            <option key={m} value={m}>
              {t(`inventory.types.${m}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('inventory.units.warehouse')}
          value={filters.warehouseId}
          onChange={setFilter('warehouseId')}
          className={pillSelectClass}
        >
          <option value="">{t('inventory.allWarehouses')}</option>
          {warehouses.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <input
          aria-label={t('inventory.units.batch')}
          placeholder={t('inventory.units.batch')}
          dir="ltr"
          value={batchInput}
          onChange={(e) => {
            setBatchInput(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} w-44`}
        />
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('inventory.movements.filters.from')}
          <input
            type="date"
            value={filters.from}
            onChange={setFilter('from')}
            className={pillSelectClass}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('inventory.movements.filters.to')}
          <input
            type="date"
            value={filters.to}
            onChange={setFilter('to')}
            className={pillSelectClass}
          />
        </label>
      </div>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        emptyTitle={t('inventory.movements.empty.title')}
        emptyHint={t('inventory.movements.empty.hint')}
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
