import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer, ScanLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import Button from '../../../components/Button';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import { inputClass, searchInputClass, pillSelectClass } from '../../../components/FormField';
import { useCan } from '../../../hooks/usePermission';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { attributesLabel } from '../../products/productForm';
import { pushToast } from '../../ui/uiSlice';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useLazyGetUnitByCodeQuery, useListUnitsQuery } from '../api';
import {
  UNIT_STATUSES,
  allowedMovements,
  qrSheetHref,
  toggleId,
  togglePage,
} from '../inventoryForm';
import MovementDrawer from '../components/MovementDrawer';
import StatusLabel from '../components/StatusLabel';
import UnitDrawer from '../components/UnitDrawer';

export default function UnitsPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const canWrite = useCan('inventory:write');
  const warehouses = useWarehouseOptions();
  const [searchInput, setSearchInput] = useState('');
  const q = useDebouncedValue(searchInput.trim());
  const [status, setStatus] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [batchInput, setBatchInput] = useState('');
  const batchRef = useDebouncedValue(batchInput.trim());
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Set());
  const [openUnit, setOpenUnit] = useState(null);
  const [movement, setMovement] = useState(null);
  const [scan, setScan] = useState('');
  const [lookup, lookupState] = useLazyGetUnitByCodeQuery();

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(warehouseId ? { warehouseId } : {}),
      ...(batchRef ? { batchRef } : {}),
    }),
    [page, q, status, warehouseId, batchRef],
  );
  const { data, error, isLoading, isFetching, refetch } = useListUnitsQuery(params);
  const rows = data ? data.items : [];
  const selectedUnits = rows.filter((u) => selected.has(u.id));
  const actions = canWrite ? allowedMovements(selectedUnits) : [];
  const resetView = (setter) => (value) => {
    setter(value);
    setPage(1);
    setSelected(new Set());
  };

  const onScan = async (e) => {
    e.preventDefault();
    if (!scan.trim()) return;
    const result = await lookup(scan.trim());
    if (result.isError) return dispatch(pushToast('error', t('inventory.units.notFound')));
    setScan('');
    return setOpenUnit(result.data.id);
  };

  const pageIds = rows.map((r) => r.id);
  const columns = [
    {
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label={t('inventory.units.selectPage')}
          checked={pageIds.length > 0 && pageIds.every((id) => selected.has(id))}
          onChange={() => setSelected((s) => togglePage(s, pageIds))}
        />
      ),
      className: 'w-10',
      render: (u) => (
        <span onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            aria-label={u.code}
            checked={selected.has(u.id)}
            onChange={() => setSelected((s) => toggleId(s, u.id))}
          />
        </span>
      ),
    },
    {
      key: 'code',
      header: t('inventory.units.code'),
      render: (u) => <span className="ltr-text font-mono text-xs">{u.code}</span>,
    },
    {
      key: 'product',
      header: t('inventory.units.product'),
      render: (u) => (
        <div>
          <p>{u.variant.productName}</p>
          <p className="text-xs text-subtle">
            <span className="ltr-text font-mono">{u.variant.sku}</span>{' '}
            {attributesLabel(u.variant.attributes)}
          </p>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: t('inventory.units.warehouse'),
      render: (u) => (u.warehouse ? u.warehouse.name : ''),
    },
    {
      key: 'status',
      header: t('inventory.units.status'),
      render: (u) => <StatusLabel status={u.status} />,
    },
    {
      key: 'batch',
      header: t('inventory.units.batch'),
      render: (u) => (
        <span className="ltr-text font-mono text-xs text-subtle">{u.batchRef || ''}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t('inventory.units.title')} subtitle={t('inventory.units.subtitle')} />

      <form onSubmit={onScan} className="flex max-w-xl gap-2">
        <div className="relative flex-1">
          <ScanLine
            size={16}
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle"
            aria-hidden="true"
          />
          <input
            aria-label={t('inventory.units.scan')}
            placeholder={t('inventory.units.scanPlaceholder')}
            dir="ltr"
            value={scan}
            onChange={(e) => setScan(e.target.value)}
            className={`${searchInputClass} ps-10`}
          />
        </div>
        <Button type="submit" variant="secondary" loading={lookupState.isFetching}>
          {t('inventory.units.lookup')}
        </Button>
      </form>

      <ListToolbar
        search={searchInput}
        onSearch={resetView(setSearchInput)}
        placeholder={t('inventory.units.searchPlaceholder')}
      >
        <select
          aria-label={t('inventory.units.warehouse')}
          value={warehouseId}
          onChange={(e) => resetView(setWarehouseId)(e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('inventory.allWarehouses')}</option>
          {warehouses.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          aria-label={t('inventory.units.status')}
          value={status}
          onChange={(e) => resetView(setStatus)(e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('inventory.allStatuses')}</option>
          {UNIT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`inventory.statuses.${s}`)}
            </option>
          ))}
        </select>
        <input
          aria-label={t('inventory.units.batch')}
          placeholder={t('inventory.units.batch')}
          dir="ltr"
          value={batchInput}
          onChange={(e) => resetView(setBatchInput)(e.target.value)}
          className={`${inputClass} w-44`}
        />
      </ListToolbar>

      {selected.size > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-full bg-brand-soft px-5 py-2"
          role="region"
          aria-label={t('inventory.units.selection')}
        >
          <span className="text-sm text-ink">
            {t('inventory.units.selected', { count: selected.size })}
          </span>
          {actions.map((type) => (
            <Button key={type} variant="secondary" onClick={() => setMovement(type)}>
              {t(`inventory.types.${type}`)}
            </Button>
          ))}
          <Link
            to={qrSheetHref({ ids: [...selected] })}
            className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-canvas"
          >
            <Printer size={16} aria-hidden="true" />
            {t('inventory.units.printLabels')}
          </Link>
          <Button variant="ghost" onClick={() => setSelected(new Set())}>
            {t('inventory.units.clearSelection')}
          </Button>
          {canWrite && actions.length === 0 && (
            <span className="text-xs text-subtle">{t('inventory.units.mixedSelection')}</span>
          )}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(u) => setOpenUnit(u.id)}
        emptyTitle={t('inventory.units.empty.title')}
        emptyHint={t('inventory.units.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={(p) => {
            setPage(p);
            setSelected(new Set());
          }}
        />
      )}

      {openUnit && <UnitDrawer unitId={openUnit} onClose={() => setOpenUnit(null)} />}
      {movement && (
        <MovementDrawer
          type={movement}
          units={selectedUnits}
          onClose={() => setMovement(null)}
          onDone={() => {
            setMovement(null);
            setSelected(new Set());
          }}
        />
      )}
    </div>
  );
}
