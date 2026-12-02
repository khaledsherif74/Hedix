import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import { pillSelectClass } from '../../../components/FormField';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import ExportCsvButton from '../../reports/components/ExportCsvButton';
import { useListOrdersQuery } from '../api';
import { ORDER_STATUSES, ORDER_TONE, currencyExponent } from '../orderStatus';

const toIsoStart = (d) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const toIsoEnd = (d) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

export default function OrdersPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [countryId, setCountryId] = useState('');
  const [kind, setKind] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim());
  const countries = useCountryOptions();

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(countryId ? { countryId } : {}),
      ...(kind ? { kind } : {}),
      ...(from ? { from: toIsoStart(from) } : {}),
      ...(to ? { to: toIsoEnd(to) } : {}),
    }),
    [page, q, status, countryId, kind, from, to],
  );
  const { data, error, isLoading, isFetching, refetch } = useListOrdersQuery(params);
  const exportParams = useMemo(() => {
    const { page: _p, pageSize: _s, ...filters } = params;
    return filters;
  }, [params]);
  const reset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const onChange = (setter) => (e) => reset(setter)(e.target.value);
  const price = (o) =>
    formatPrice(o.totalMinor, currencyExponent(countries.items, o.currencyCode), o.currencyCode);

  const columns = [
    {
      key: 'code',
      header: t('orders.columns.code'),
      render: (o) => <span className="ltr-text font-mono text-xs">{o.code}</span>,
    },
    {
      key: 'status',
      header: t('orders.columns.status'),
      render: (o) => (
        <StatusBadge tone={ORDER_TONE[o.status]}>{t(`orders.status.${o.status}`)}</StatusBadge>
      ),
    },
    { key: 'product', header: t('orders.columns.product'), render: (o) => o.productName || '' },
    {
      key: 'total',
      header: t('orders.columns.total'),
      render: (o) => <span className="ltr-text font-mono text-xs">{price(o)}</span>,
    },
    {
      key: 'customer',
      header: t('orders.columns.customer'),
      render: (o) => <span className="ltr-text">{o.customerEmail}</span>,
    },
    {
      key: 'machine',
      header: t('orders.columns.machine'),
      render: (o) => <span className="ltr-text font-mono text-xs">{o.machineCode}</span>,
    },
    {
      key: 'pickup',
      header: t('orders.columns.pickup'),
      render: (o) =>
        o.pickupAt ? formatDateTime(o.pickupAt, i18n.language) : t('orders.kind.instant'),
    },
    {
      key: 'created',
      header: t('orders.columns.created'),
      render: (o) => formatDateTime(o.createdAt, i18n.language),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('orders.title')}
        subtitle={t('orders.subtitle')}
        action={<ExportCsvButton path="/reports/orders.csv" params={exportParams} name="orders" />}
      />
      <ListToolbar
        search={search}
        onSearch={reset(setSearch)}
        placeholder={t('orders.searchPlaceholder')}
      >
        <select
          aria-label={t('orders.columns.status')}
          value={status}
          onChange={onChange(setStatus)}
          className={pillSelectClass}
        >
          <option value="">{t('orders.filters.allStatuses')}</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`orders.status.${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('orders.filters.kind')}
          value={kind}
          onChange={onChange(setKind)}
          className={pillSelectClass}
        >
          <option value="">{t('orders.filters.allKinds')}</option>
          <option value="instant">{t('orders.kind.instant')}</option>
          <option value="reservation">{t('orders.kind.reservation')}</option>
        </select>
        {countries.options.length > 1 && (
          <select
            aria-label={t('orders.filters.country')}
            value={countryId}
            onChange={onChange(setCountryId)}
            className={pillSelectClass}
          >
            <option value="">{t('orders.filters.allCountries')}</option>
            {countries.options.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('orders.filters.from')}
          <input
            type="date"
            value={from}
            onChange={onChange(setFrom)}
            className={pillSelectClass}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('orders.filters.to')}
          <input type="date" value={to} onChange={onChange(setTo)} className={pillSelectClass} />
        </label>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(o) => navigate(`/admin/orders/${o.id}`)}
        emptyTitle={t('orders.empty.title')}
        emptyHint={t('orders.empty.hint')}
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
