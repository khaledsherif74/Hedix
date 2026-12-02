import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import PageHeader from '../../../components/PageHeader';
import { pillSelectClass } from '../../../components/FormField';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useGetStockQuery } from '../api';
import StatusLabel from '../components/StatusLabel';

export default function StockPage() {
  const { t } = useTranslation();
  const warehouses = useWarehouseOptions();
  const [warehouseId, setWarehouseId] = useState('');
  const params = useMemo(() => (warehouseId ? { warehouseId } : {}), [warehouseId]);
  const { data, error, isLoading, isFetching, refetch } = useGetStockQuery(params);

  const rows = (data || []).map((r) => ({
    ...r,
    id: `${r.warehouse ? r.warehouse.id : 'none'}:${r.variantId}:${r.status}`,
  }));
  const columns = [
    {
      key: 'warehouse',
      header: t('inventory.units.warehouse'),
      render: (r) => (r.warehouse ? r.warehouse.name : ''),
    },
    {
      key: 'product',
      header: t('inventory.units.product'),
      render: (r) => (
        <div>
          <p>{r.productName}</p>
          <p className="ltr-text font-mono text-xs text-subtle">{r.sku}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('inventory.units.status'),
      render: (r) => <StatusLabel status={r.status} />,
    },
    {
      key: 'count',
      header: t('inventory.stock.count'),
      className: 'text-end',
      render: (r) => <span className="font-medium tabular-nums">{r.count}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t('inventory.stock.title')} subtitle={t('inventory.stock.subtitle')} />
      <select
        aria-label={t('inventory.units.warehouse')}
        value={warehouseId}
        onChange={(e) => setWarehouseId(e.target.value)}
        className={pillSelectClass}
      >
        <option value="">{t('inventory.allWarehouses')}</option>
        {warehouses.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        emptyTitle={t('inventory.stock.empty.title')}
        emptyHint={t('inventory.stock.empty.hint')}
      />
    </div>
  );
}
