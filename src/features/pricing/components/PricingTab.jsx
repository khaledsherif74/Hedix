import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import DataTable from '../../../components/DataTable';
import Drawer from '../../../components/Drawer';
import FormField, { inputClass, pillSelectClass } from '../../../components/FormField';
import ListToolbar from '../../../components/ListToolbar';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatMinor, formatPrice, toMinor } from '../../../utils/money';
import { useCategoryOptions } from '../../categories/hooks';
import { useMarkets } from '../../countries/hooks';
import ExportCsvButton from '../../reports/components/ExportCsvButton';
import { pushToast } from '../../ui/uiSlice';
import {
  useGetPricingQuery,
  usePreviewPricingImportMutation,
  usePreviewPricingMutation,
} from '../api';
import ReviewChanges from './ReviewChanges';

const PAGE = 50;
const STATUS_TONE = { ACTIVE: 'success', DRAFT: 'warning', ARCHIVED: 'neutral' };

function BulkForm({ market, target, onPreview }) {
  const { t } = useTranslation();
  const [field, setField] = useState('price');
  const [mode, setMode] = useState('percent');
  const [value, setValue] = useState('');
  const [preview, { isLoading }] = usePreviewPricingMutation();
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    const res = await preview({
      countryId: market.countryId,
      currencyCode: market.currencyCode,
      field,
      mode,
      value: value.trim(),
      ...target.body,
    });
    if (res.error) return setError(errorMessage(t, getApiError(res.error)));
    return onPreview(res.data);
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm text-subtle">{target.label}</p>
      <FormField id="bulk-field" label={t('pricing.bulk.field')}>
        <select
          id="bulk-field"
          value={field}
          onChange={(e) => setField(e.target.value)}
          className={inputClass}
        >
          <option value="price">{t('pricing.columns.price')}</option>
          <option value="cost">{t('pricing.columns.cost')}</option>
        </select>
      </FormField>
      <FormField id="bulk-mode" label={t('pricing.bulk.mode')}>
        <select
          id="bulk-mode"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className={inputClass}
        >
          {['set', 'percent', 'amount'].map((m) => (
            <option key={m} value={m}>
              {t(`pricing.bulk.modes.${m}`, { currency: market.currencyCode })}
            </option>
          ))}
        </select>
      </FormField>
      <FormField
        id="bulk-value"
        label={t('pricing.bulk.value')}
        hint={t(`pricing.bulk.hints.${mode}`)}
        error={error}
      >
        <input
          id="bulk-value"
          inputMode="decimal"
          dir="ltr"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={inputClass}
        />
      </FormField>
      <Button type="submit" loading={isLoading} disabled={!value.trim()}>
        {t('pricing.bulk.preview')}
      </Button>
    </form>
  );
}

function EditForm({ market, row, onPreview }) {
  const { t } = useTranslation();
  const show = (v) => (v === null ? '' : formatMinor(v, market.exponent));
  const [price, setPrice] = useState(show(row.priceMinor));
  const [cost, setCost] = useState(show(row.costMinor));
  const [error, setError] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const p = toMinor(price, market.exponent);
    const c = cost.trim() === '' ? null : toMinor(cost, market.exponent);
    const errs = {};
    if (!p || BigInt(p) <= 0n) errs.price = t('pricing.edit.priceRequired');
    if (cost.trim() !== '' && c === null) errs.cost = t('pricing.edit.invalid');
    setError(errs);
    if (Object.keys(errs).length) return;
    const same = p === (row.priceMinor ?? null) && c === (row.costMinor ?? null);
    onPreview({
      changes: same
        ? []
        : [
            {
              variantId: row.variantId,
              sku: row.sku,
              productName: row.productName,
              oldPriceMinor: row.priceMinor,
              oldCostMinor: row.costMinor,
              newPriceMinor: p,
              newCostMinor: c,
              belowCost: c !== null && BigInt(p) < BigInt(c),
            },
          ],
      unchanged: same ? 1 : 0,
      belowCost: c !== null && BigInt(p) < BigInt(c) ? 1 : 0,
    });
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <p className="font-semibold text-ink">{row.productName}</p>
        <p className="ltr-text font-mono text-xs text-subtle">{row.sku}</p>
      </div>
      <FormField
        id="edit-cost"
        label={`${t('pricing.columns.cost')} (${market.currencyCode})`}
        error={error.cost}
        hint={t('pricing.edit.costHint')}
      >
        <input
          id="edit-cost"
          dir="ltr"
          inputMode="decimal"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
          className={inputClass}
        />
      </FormField>
      <FormField
        id="edit-price"
        label={`${t('pricing.columns.price')} (${market.currencyCode})`}
        error={error.price}
        required
      >
        <input
          id="edit-price"
          dir="ltr"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={inputClass}
        />
      </FormField>
      <Button type="submit">{t('pricing.bulk.preview')}</Button>
    </form>
  );
}

export default function PricingTab() {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const canWrite = useCan('pricebooks:write');
  const markets = useMarkets();
  const categories = useCategoryOptions();
  const [marketKey, setMarketKey] = useState('');
  const market = markets.find((m) => m.key === marketKey) || markets[0];
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [filters, setFilters] = useState({
    categoryId: '',
    status: '',
    priced: '',
    belowCost: false,
  });
  const [sort, setSort] = useState({ by: 'product', dir: 'asc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Set());
  const [panel, setPanel] = useState(null); // {kind, target|row, result, source}
  const fileRef = useRef(null);
  const [importPreview, { isLoading: importing }] = usePreviewPricingImportMutation();

  const filter = useMemo(
    () => ({
      ...(search ? { search } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.priced ? { priced: filters.priced } : {}),
      ...(filters.belowCost ? { belowCost: true } : {}),
    }),
    [search, filters],
  );
  const params = market && {
    countryId: market.countryId,
    currencyCode: market.currencyCode,
    page,
    pageSize: PAGE,
    sort: sort.by,
    dir: sort.dir,
    locale: i18n.language,
    ...filter,
  };
  const { data, error, isLoading, isFetching, refetch } = useGetPricingQuery(params, {
    skip: !market,
  });
  useEffect(() => setSelected(new Set()), [marketKey, filter]);

  if (!market) return <p className="text-sm text-subtle">{t('pricing.noMarkets')}</p>;
  const money = (v) => (v === null ? '—' : formatPrice(v, market.exponent, market.currencyCode));
  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const sortHeader = (by, label) => (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-semibold hover:text-ink"
      onClick={() => setSort((s) => ({ by, dir: s.by === by && s.dir === 'asc' ? 'desc' : 'asc' }))}
    >
      {label}
      {sort.by === by && <span aria-hidden="true">{sort.dir === 'asc' ? '↑' : '↓'}</span>}
    </button>
  );
  const items = data ? data.items : [];
  const pageIds = items.map((r) => r.variantId);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const columns = [
    ...(canWrite
      ? [
          {
            key: 'select',
            className: 'w-10',
            header: (
              <input
                type="checkbox"
                aria-label={t('pricing.selectPage')}
                checked={allOnPage}
                onChange={() =>
                  setSelected((s) => {
                    const n = new Set(s);
                    pageIds.forEach((id) => (allOnPage ? n.delete(id) : n.add(id)));
                    return n;
                  })
                }
              />
            ),
            render: (r) => (
              <input
                type="checkbox"
                aria-label={r.sku}
                checked={selected.has(r.variantId)}
                onClick={(e) => e.stopPropagation()}
                onChange={() => toggle(r.variantId)}
              />
            ),
          },
        ]
      : []),
    {
      key: 'product',
      header: sortHeader('product', t('pricing.columns.product')),
      render: (r) => (
        <div>
          <p className="font-medium">{r.productName}</p>
          <p className="ltr-text font-mono text-xs text-subtle">
            {r.sku} · {r.productCode}
          </p>
        </div>
      ),
    },
    { key: 'category', header: t('pricing.columns.category'), render: (r) => r.categoryName || '' },
    {
      key: 'cost',
      header: sortHeader('cost', t('pricing.columns.cost')),
      render: (r) => (
        <span className="ltr-text whitespace-nowrap font-mono">{money(r.costMinor)}</span>
      ),
    },
    {
      key: 'price',
      header: sortHeader('price', t('pricing.columns.price')),
      render: (r) =>
        r.priceMinor === null ? (
          <StatusBadge tone="warning">{t('pricing.unpriced')}</StatusBadge>
        ) : (
          <span className="ltr-text whitespace-nowrap font-mono font-semibold">
            {money(r.priceMinor)}
          </span>
        ),
    },
    {
      key: 'margin',
      header: sortHeader('margin', t('pricing.columns.margin')),
      render: (r) =>
        r.marginBp === null ? (
          '—'
        ) : (
          <span
            className={`ltr-text whitespace-nowrap font-mono ${r.belowCost ? 'text-danger' : 'text-ink'}`}
          >
            {money(r.marginMinor)} · {(r.marginBp / 100).toFixed(1)}%
          </span>
        ),
    },
    {
      key: 'status',
      header: t('pricing.columns.status'),
      render: (r) => (
        <StatusBadge tone={STATUS_TONE[r.productStatus]}>
          {t(`products.statuses.${r.productStatus}`)}
        </StatusBadge>
      ),
    },
  ];

  const onImport = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const res = await importPreview({
      countryId: market.countryId,
      currencyCode: market.currencyCode,
      csv: await file.text(),
    });
    if (res.error) {
      dispatch(pushToast('error', errorMessage(t, getApiError(res.error))));
      return;
    }
    setPanel({
      kind: 'review',
      title: t('pricing.import.title'),
      result: res.data,
      source: 'import',
    });
  };

  const close = () => setPanel(null);
  const done = () => {
    setPanel(null);
    setSelected(new Set());
  };
  const bulk = (variantIds) =>
    setPanel({
      kind: 'bulk',
      title: t('pricing.bulk.title'),
      target: variantIds
        ? { body: { variantIds }, label: t('pricing.bulk.selected', { count: variantIds.length }) }
        : { body: { filter }, label: t('pricing.bulk.filtered', { count: data ? data.total : 0 }) },
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t('pricing.market')}
          value={market.key}
          onChange={(e) => {
            setMarketKey(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          {markets.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
        {data && (
          <p className="text-sm text-subtle">
            {t('pricing.counts', {
              priced: data.counts.priced,
              all: data.counts.all,
              below: data.counts.belowCost,
            })}
          </p>
        )}
        <div className="ms-auto flex flex-wrap gap-2">
          <ExportCsvButton
            path="/pricing/export.csv"
            params={{
              countryId: market.countryId,
              currencyCode: market.currencyCode,
              locale: i18n.language,
              ...filter,
            }}
            name={`prices-${market.currencyCode}`}
            permission="pricebooks:read"
          />
          {canWrite && (
            <>
              <Button
                variant="secondary"
                loading={importing}
                onClick={() => fileRef.current.click()}
              >
                {t('pricing.import.button')}
              </Button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={onImport} />
              <Button
                variant="secondary"
                disabled={!selected.size}
                onClick={() => bulk([...selected])}
              >
                {t('pricing.bulk.selectedButton', { count: selected.size })}
              </Button>
              <Button disabled={!data || !data.total} onClick={() => bulk(null)}>
                {t('pricing.bulk.filteredButton', { count: data ? data.total : 0 })}
              </Button>
            </>
          )}
        </div>
      </div>
      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('pricing.searchPlaceholder')}
      >
        <select
          aria-label={t('pricing.columns.category')}
          value={filters.categoryId}
          onChange={(e) => setFilter('categoryId', e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('products.allCategories')}</option>
          {categories.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          aria-label={t('pricing.columns.status')}
          value={filters.status}
          onChange={(e) => setFilter('status', e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('common.all')}</option>
          {['ACTIVE', 'DRAFT'].map((s) => (
            <option key={s} value={s}>
              {t(`products.statuses.${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('pricing.filters.priced')}
          value={filters.priced}
          onChange={(e) => setFilter('priced', e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('pricing.filters.anyPrice')}</option>
          <option value="priced">{t('pricing.filters.priced')}</option>
          <option value="unpriced">{t('pricing.filters.unpriced')}</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={filters.belowCost}
            onChange={(e) => setFilter('belowCost', e.target.checked)}
          />
          {t('pricing.filters.belowCost')}
        </label>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={items.map((r) => ({ ...r, id: r.variantId }))}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={
          canWrite
            ? (r) => setPanel({ kind: 'edit', title: t('pricing.edit.title'), row: r })
            : undefined
        }
        emptyTitle={t('pricing.empty.title')}
        emptyHint={t('pricing.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      <Drawer open={Boolean(panel)} title={panel ? panel.title : ''} onClose={close}>
        {panel && panel.kind === 'bulk' && (
          <BulkForm
            market={market}
            target={panel.target}
            onPreview={(result) =>
              setPanel({ ...panel, kind: 'review', result, source: 'bulk', back: panel })
            }
          />
        )}
        {panel && panel.kind === 'edit' && (
          <EditForm
            market={market}
            row={panel.row}
            onPreview={(result) =>
              setPanel({ ...panel, kind: 'review', result, source: 'manual', back: panel })
            }
          />
        )}
        {panel && panel.kind === 'review' && (
          <ReviewChanges
            market={market}
            result={panel.result}
            source={panel.source}
            onDone={done}
            onBack={() => (panel.back ? setPanel(panel.back) : close())}
          />
        )}
      </Drawer>
    </div>
  );
}
