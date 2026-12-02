import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import { pillSelectClass } from '../../../components/FormField';
import PageHeader from '../../../components/PageHeader';
import Tabs from '../../../components/Tabs';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import { currencyExponent } from '../../orders/orderStatus';
import { useGetSalesReportQuery } from '../api';
import ExportCsvButton from '../components/ExportCsvButton';

const GROUPS = ['day', 'country', 'machine', 'product'];
const dayString = (d) => d.toISOString().slice(0, 10);
const toIsoStart = (d) => new Date(`${d}T00:00:00`).toISOString();
const toIsoEnd = (d) => new Date(`${d}T23:59:59.999`).toISOString();

function Stat({ label, children }) {
  return (
    <div>
      <p className="text-xs font-semibold text-subtle">{label}</p>
      <p className="ltr-text mt-1 font-mono text-lg font-extrabold text-ink">{children}</p>
    </div>
  );
}

export default function ReportsPage() {
  const { t } = useTranslation();
  const today = new Date();
  const [from, setFrom] = useState(dayString(new Date(today.getTime() - 29 * 86400000)));
  const [to, setTo] = useState(dayString(today));
  const [groupBy, setGroupBy] = useState('day');
  const [countryId, setCountryId] = useState('');
  const countries = useCountryOptions();

  const valid = from && to && from <= to;
  const params = useMemo(
    () => ({
      from: from && toIsoStart(from),
      to: to && toIsoEnd(to),
      groupBy,
      ...(countryId ? { countryId } : {}),
    }),
    [from, to, groupBy, countryId],
  );
  const { data, error, isFetching, refetch } = useGetSalesReportQuery(params, { skip: !valid });
  const money = (minor, currencyCode) =>
    formatPrice(minor, currencyExponent(countries.items, currencyCode), currencyCode);

  const maxBy = useMemo(() => {
    const m = {};
    for (const r of (data && data.rows) || []) {
      const v = Number(r.grossMinor);
      m[r.currencyCode] = Math.max(m[r.currencyCode] || 0, v);
    }
    return m;
  }, [data]);

  const columns = [
    {
      key: 'label',
      header: t(`reports.groupBy.${groupBy}`),
      render: (r) => <span className={groupBy === 'product' ? '' : 'ltr-text'}>{r.label}</span>,
    },
    { key: 'orders', header: t('reports.columns.orders'), render: (r) => r.orders },
    {
      key: 'gross',
      header: t('reports.columns.gross'),
      render: (r) => (
        <div className="flex min-w-40 items-center gap-3">
          <span className="ltr-text w-32 shrink-0 font-mono text-xs">
            {money(r.grossMinor, r.currencyCode)}
          </span>
          <span
            aria-hidden="true"
            className="h-2 rounded-full bg-brand/70"
            style={{
              width: `${maxBy[r.currencyCode] ? (Number(r.grossMinor) / maxBy[r.currencyCode]) * 100 : 0}%`,
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        action={valid && <ExportCsvButton path="/reports/sales.csv" params={params} name="sales" />}
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('orders.filters.from')}
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
            className={pillSelectClass}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('orders.filters.to')}
          <input
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
            className={pillSelectClass}
          />
        </label>
        {countries.options.length > 1 && (
          <select
            aria-label={t('orders.filters.country')}
            value={countryId}
            onChange={(e) => setCountryId(e.target.value)}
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
      </div>
      {!valid && <p className="text-sm text-danger">{t('reports.badRange')}</p>}
      {data && data.summary.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.summary.map((s) => (
            <div
              key={s.currencyCode}
              className="grid grid-cols-2 gap-4 rounded-lg border border-line/60 bg-surface p-5 shadow-card"
            >
              <Stat label={t('reports.summary.gross', { currency: s.currencyCode })}>
                {money(s.grossMinor, s.currencyCode)}
              </Stat>
              <Stat label={t('reports.summary.orders')}>{s.orders}</Stat>
              <Stat label={t('reports.summary.refunded', { count: s.refunds })}>
                {money(s.refundedMinor, s.currencyCode)}
              </Stat>
              <Stat label={t('reports.summary.net')}>
                {BigInt(s.netMinor) < 0n
                  ? `-${money(String(-BigInt(s.netMinor)), s.currencyCode)}`
                  : money(s.netMinor, s.currencyCode)}
              </Stat>
            </div>
          ))}
        </div>
      )}
      <Tabs
        label={t('reports.groupByLabel')}
        value={groupBy}
        onChange={setGroupBy}
        tabs={GROUPS.map((g) => ({ key: g, label: t(`reports.groupBy.${g}`) }))}
      />
      <DataTable
        columns={columns}
        rows={data ? data.rows.map((r) => ({ ...r, id: `${r.key}|${r.currencyCode}` })) : []}
        loading={isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        emptyTitle={t('reports.empty.title')}
        emptyHint={t('reports.empty.hint')}
      />
    </div>
  );
}
