import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import Spinner from '../../../components/Spinner';
import StatusBadge from '../../../components/StatusBadge';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { selectUser } from '../../auth/authSlice';
import { useCountryOptions } from '../../countries/hooks';
import { ORDER_TONE, currencyExponent } from '../../orders/orderStatus';
import { useGetAlertsQuery } from '../../reports/api';
import { useGetOverviewQuery } from '../api';

const SEVERITY_TONE = { critical: 'danger', warning: 'warning', info: 'neutral' };
const card = 'rounded-lg border border-line/60 bg-surface p-5 shadow-card';
const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

function Kpi({ label, value, hint, tone }) {
  return (
    <div className={card}>
      <p className="text-xs font-semibold text-subtle">{label}</p>
      <div
        className={`ltr-text mt-2 font-mono text-2xl font-extrabold ${tone === 'danger' ? 'text-danger' : 'text-ink'}`}
      >
        {value}
      </div>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className={card} aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function RankList({ rows, money, empty }) {
  const max = Math.max(1, ...rows.map((r) => r.orders));
  if (!rows.length) return <p className="text-sm text-subtle">{empty}</p>;
  return (
    <ol className="space-y-3">
      {rows.map((r) => (
        <li key={`${r.key}-${r.currencyCode}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink">{r.label}</span>
            <span className="ltr-text shrink-0 font-mono font-semibold text-ink">{r.orders}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-line/50">
              <div
                className="h-1.5 rounded-full bg-brand"
                style={{ width: `${pct(r.orders, max)}%` }}
              />
            </div>
            <span className="ltr-text shrink-0 font-mono text-xs text-subtle">
              {money(r.grossMinor, r.currencyCode)}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function OrdersChart({ rows, locale }) {
  const { t } = useTranslation();
  const days = [];
  for (let i = 13; i >= 0; i -= 1) {
    days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  }
  const currencies = [...new Set(rows.map((r) => r.currencyCode))].sort();
  const count = (day, c) => rows.find((r) => r.day === day && r.currencyCode === c)?.orders || 0;
  const totals = days.map((d) => currencies.reduce((a, c) => a + count(d, c), 0));
  const max = Math.max(1, ...totals);
  const shades = ['bg-brand', 'bg-brand/60', 'bg-brand/30'];
  const dayLabel = (d) =>
    new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { day: 'numeric', month: 'short' }).format(
      new Date(d),
    );
  return (
    <div>
      <div
        className="flex h-40 items-end gap-1.5"
        role="img"
        aria-label={t('dashboard.ordersChart')}
      >
        {days.map((d, i) => (
          <div
            key={d}
            className="flex h-full flex-1 flex-col justify-end"
            title={`${d}: ${totals[i]}`}
          >
            {currencies.map((c, ci) => {
              const n = count(d, c);
              return n ? (
                <div
                  key={c}
                  className={`${shades[ci % shades.length]} first:rounded-t`}
                  style={{ height: `${pct(n, max)}%` }}
                />
              ) : null;
            })}
          </div>
        ))}
      </div>
      <div className="ltr-text mt-2 flex justify-between text-xs text-subtle">
        <span>{dayLabel(days[0])}</span>
        <span>{dayLabel(days[13])}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-subtle">
        {currencies.map((c, ci) => (
          <span key={c} className="flex items-center gap-1.5">
            <i className={`h-2 w-2 rounded-full ${shades[ci % shades.length]}`} />
            {c}
          </span>
        ))}
        <span>{t('dashboard.ordersNotMoney')}</span>
      </div>
    </div>
  );
}

function AlertsPanel() {
  const { t } = useTranslation();
  const { data } = useGetAlertsQuery(undefined, { pollingInterval: 60000 });
  const groups = (data?.groups || []).filter((g) => g.count > 0);
  return (
    <Panel
      title={t('dashboard.alerts')}
      action={
        <Link to="/admin/operations" className="text-xs font-semibold text-brand hover:underline">
          {t('dashboard.openOperations')}
        </Link>
      }
    >
      {!data ? (
        <Spinner />
      ) : groups.length ? (
        <ul className="divide-y divide-line/60">
          {groups.map((g) => (
            <li key={g.key} className="flex items-center justify-between gap-2 py-2.5 text-sm">
              <span className="text-ink">{t(`operations.groups.${g.key}`)}</span>
              <StatusBadge tone={SEVERITY_TONE[g.severity]}>{g.count}</StatusBadge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ok">{t('dashboard.allClear')}</p>
      )}
    </Panel>
  );
}

export default function OverviewPage() {
  const { t, i18n } = useTranslation();
  const user = useSelector(selectUser);
  const canAlerts = useCan('machines:read');
  const { data, error, isLoading, isFetching, refetch } = useGetOverviewQuery(undefined, {
    pollingInterval: 60000,
  });
  const countries = useCountryOptions();
  if (!user) return null;

  const money = (minor, currencyCode) =>
    formatPrice(minor, currencyExponent(countries.items, currencyCode), currencyCode);
  const when = (d) =>
    d
      ? new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(d))
      : '—';

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
          {t('overview.welcome', { name: user.fullName })}
        </h1>
        <p className="mt-1 text-sm text-subtle">
          {user.role.name} ·{' '}
          {user.isGlobal
            ? t('overview.global')
            : t('overview.scoped', { count: user.scopes.length })}
          {data && ` · ${t('dashboard.updated', { when: when(data.generatedAt) })}`}
        </p>
      </div>
      <Button variant="secondary" onClick={refetch} loading={isFetching}>
        {t('dashboard.refresh')}
      </Button>
    </div>
  );

  if (isLoading) return <Spinner />;
  if (error)
    return (
      <div className="space-y-6">
        {header}
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      </div>
    );

  const { machines, sales, orders, inventory, refill } = data;
  const kpis = [];
  if (sales) {
    const prev = (c) => sales.prev24h.find((p) => p.currencyCode === c);
    if (!sales.last24h.length)
      kpis.push(
        <Kpi key="sales" label={t('dashboard.sales24h')} value="0" hint={t('dashboard.noSales')} />,
      );
    for (const s of sales.last24h) {
      const p = prev(s.currencyCode);
      kpis.push(
        <Kpi
          key={`sales-${s.currencyCode}`}
          label={t('dashboard.sales24hIn', { currency: s.currencyCode })}
          value={money(s.netMinor, s.currencyCode)}
          hint={t('dashboard.ordersVsPrev', { count: s.orders, prev: p ? p.orders : 0 })}
        />,
      );
    }
  }
  if (machines) {
    kpis.push(
      <Kpi
        key="online"
        label={t('dashboard.machinesOnline')}
        value={`${machines.online} / ${machines.total}`}
        hint={t('dashboard.offline', { count: machines.offline })}
        tone={machines.offline ? 'danger' : undefined}
      />,
      <Kpi
        key="fill"
        label={t('dashboard.slotFill')}
        value={`${pct(machines.filled, machines.slots)}%`}
        hint={t('dashboard.unitsInSlots', { filled: machines.filled, slots: machines.slots })}
      />,
    );
  }
  if (orders) {
    kpis.push(
      <Kpi
        key="res"
        label={t('dashboard.pendingReservations')}
        value={orders.pendingReservations}
      />,
      <Kpi
        key="fail"
        label={t('dashboard.releaseFailed')}
        value={orders.releaseFailed24h}
        hint={t('dashboard.reviewRequired', { count: orders.reviewRequired })}
        tone={orders.releaseFailed24h || orders.reviewRequired ? 'danger' : undefined}
      />,
      <Kpi
        key="refunds"
        label={t('dashboard.refundsPending')}
        value={orders.refundsPending.reduce((a, r) => a + r.count, 0)}
        hint={
          orders.refundsPending.map((r) => money(r.amountMinor, r.currencyCode)).join(' · ') ||
          undefined
        }
      />,
    );
  }
  if (inventory) {
    kpis.push(
      <Kpi
        key="units"
        label={t('dashboard.unitsInWarehouse')}
        value={inventory.IN_WAREHOUSE || 0}
        hint={t('dashboard.unitsBreakdown', {
          slot: inventory.IN_SLOT || 0,
          sold: inventory.SOLD || 0,
          damaged: inventory.DAMAGED || 0,
        })}
      />,
    );
  }
  if (refill) {
    kpis.push(
      <Kpi
        key="refill"
        label={t('dashboard.refillOpen')}
        value={refill.open}
        hint={t('dashboard.refillDone', { count: refill.closed24h })}
      />,
    );
  }

  const nothing = !kpis.length;
  return (
    <div className="space-y-6">
      {header}
      {nothing ? (
        <p className="text-sm text-subtle">{t('dashboard.nothing')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{kpis}</div>
      )}

      {(sales || (machines && canAlerts)) && (
        <div className="grid gap-4 lg:grid-cols-3">
          {sales && (
            <div className="lg:col-span-2">
              <Panel title={t('dashboard.ordersChart')}>
                <OrdersChart rows={sales.ordersByDay} locale={i18n.language} />
              </Panel>
            </div>
          )}
          {machines && canAlerts && <AlertsPanel />}
        </div>
      )}

      {sales && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title={t('dashboard.topMachines')}
            action={
              <Link
                to="/admin/reports"
                className="text-xs font-semibold text-brand hover:underline"
              >
                {t('dashboard.openReports')}
              </Link>
            }
          >
            <RankList rows={sales.topMachines} money={money} empty={t('dashboard.noSales')} />
          </Panel>
          <Panel title={t('dashboard.topProducts')}>
            <RankList rows={sales.topProducts} money={money} empty={t('dashboard.noSales')} />
          </Panel>
        </div>
      )}

      {(machines || orders) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {machines && (
            <Panel
              title={t('dashboard.fleet')}
              action={
                <Link
                  to="/admin/machines"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  {t('dashboard.allMachines', { count: machines.total })}
                </Link>
              }
            >
              <ul className="divide-y divide-line/60">
                {machines.fleet.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <Link to={`/admin/machines/${m.id}`} className="min-w-0 hover:underline">
                      <span className="ltr-text font-mono font-semibold text-ink">{m.code}</span>{' '}
                      <span className="text-subtle">{m.locationName}</span>
                    </Link>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="ltr-text font-mono text-xs text-subtle">
                        {pct(m.filled, m.slots)}%
                      </span>
                      <StatusBadge tone={m.connectivity === 'ONLINE' ? 'success' : 'danger'}>
                        {t(`machines.connectivity.${m.connectivity}`, {
                          defaultValue: m.connectivity,
                        })}
                      </StatusBadge>
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {orders && (
            <Panel
              title={t('dashboard.recentOrders')}
              action={
                <Link
                  to="/admin/orders"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  {t('dashboard.allOrders')}
                </Link>
              }
            >
              {orders.recent.length ? (
                <ul className="divide-y divide-line/60">
                  {orders.recent.map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <Link to={`/admin/orders/${o.id}`} className="min-w-0 hover:underline">
                        <span className="ltr-text font-mono font-semibold text-ink">{o.code}</span>{' '}
                        <span className="text-subtle">
                          {o.machineCode} · {when(o.paidAt)}
                        </span>
                      </Link>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="ltr-text font-mono text-xs text-ink">
                          {money(o.totalMinor, o.currencyCode)}
                        </span>
                        <StatusBadge tone={ORDER_TONE[o.status]}>
                          {t(`orders.status.${o.status}`)}
                        </StatusBadge>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-subtle">{t('dashboard.noSales')}</p>
              )}
            </Panel>
          )}
        </div>
      )}
    </div>
  );
}
