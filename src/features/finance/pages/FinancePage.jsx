import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import { inputClass, pillSelectClass } from '../../../components/FormField';
import PageHeader from '../../../components/PageHeader';
import Spinner from '../../../components/Spinner';
import StatusBadge from '../../../components/StatusBadge';
import Tabs from '../../../components/Tabs';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatMinor, formatPrice, toMinor } from '../../../utils/money';
import { useMarkets } from '../../countries/hooks';
import { pushToast } from '../../ui/uiSlice';
import {
  useGetBalancesQuery,
  useGetCashflowQuery,
  useGetFinanceDashboardQuery,
  useGetPnlQuery,
  useListFeesQuery,
  useListLocksQuery,
  useLockMonthMutation,
  useSetFeeMutation,
  useUnlockMonthMutation,
} from '../api';
import ExpensesTab, { CATEGORIES } from './ExpensesTab';

const card = 'rounded-lg border border-line/60 bg-surface p-5 shadow-card';
const thisMonth = () => new Date().toISOString().slice(0, 7);
const addMonths = (m, n) => {
  const i = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
};
const big = (v) => BigInt(v ?? 0);
const pct = (bp) => (bp === null || bp === undefined ? '—' : `${(bp / 100).toFixed(1)}%`);

function useMoney(market) {
  return (v) =>
    v === null || v === undefined ? '—' : formatPrice(v, market.exponent, market.currencyCode);
}

function Delta({ now, before }) {
  const { t } = useTranslation();
  const a = big(now);
  const b = big(before);
  if (b === 0n) return <span className="text-xs text-subtle">{t('finance.noPrevious')}</span>;
  const change = Number(((a - b) * 1000n) / (b < 0n ? -b : b)) / 10;
  return (
    <span className={`ltr-text text-xs font-semibold ${change >= 0 ? 'text-ok' : 'text-danger'}`}>
      {change >= 0 ? '+' : ''}
      {change.toFixed(1)}% {t('finance.vsPrevious')}
    </span>
  );
}

function Kpi({ label, value, children, tone }) {
  return (
    <div className={card}>
      <p className="text-xs font-semibold text-subtle">{label}</p>
      <p
        className={`ltr-text mt-2 font-mono text-2xl font-extrabold ${tone === 'danger' ? 'text-danger' : 'text-ink'}`}
      >
        {value}
      </p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Bars({ rows, money }) {
  const { t } = useTranslation();
  const max = rows.reduce(
    (m, r) => [r.netSales, r.netProfit].reduce((x, v) => (big(v) > x ? big(v) : x), m),
    1n,
  );
  const h = (v) => `${Math.max(0, Number((big(v) * 100n) / max))}%`;
  return (
    <div>
      <div
        className="flex h-44 items-end gap-3"
        role="img"
        aria-label={t('finance.dashboard.trend')}
      >
        {rows.map((r) => (
          <div
            key={r.month}
            className="flex h-full flex-1 items-end justify-center gap-1"
            title={`${r.month}: ${money(r.netSales)} / ${money(r.netProfit)}`}
          >
            <div className="w-1/3 rounded-t bg-brand/40" style={{ height: h(r.netSales) }} />
            <div
              className={`w-1/3 rounded-t ${big(r.netProfit) < 0n ? 'bg-danger' : 'bg-brand'}`}
              style={{ height: h(r.netProfit) }}
            />
          </div>
        ))}
      </div>
      <div className="ltr-text mt-2 flex gap-3 text-xs text-subtle">
        {rows.map((r) => (
          <span key={r.month} className="flex-1 text-center">
            {r.month.slice(2)}
          </span>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-subtle">
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-brand/40" />
          {t('finance.lines.netSales')}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-brand" />
          {t('finance.lines.netProfit')}
        </span>
      </div>
    </div>
  );
}

function BalanceCards({ balances, money }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Kpi label={t('finance.balances.wallet')} value={money(balances.walletLiability.amountMinor)}>
        <p className="text-xs text-subtle">
          {t('finance.balances.holders', { count: balances.walletLiability.holders })}
        </p>
      </Kpi>
      <Kpi label={t('finance.balances.refunds')} value={money(balances.refundsPending.amountMinor)}>
        <p className="text-xs text-subtle">
          {t('finance.balances.orders', { count: balances.refundsPending.count })}
        </p>
      </Kpi>
      <Kpi label={t('finance.balances.stock')} value={money(balances.stockAtCost.valueMinor)}>
        <p className="text-xs text-subtle">
          {t('finance.balances.units', { count: balances.stockAtCost.units })}
          {balances.stockAtCost.unitsWithoutCost > 0 &&
            ` · ${t('finance.balances.noCost', { count: balances.stockAtCost.unitsWithoutCost })}`}
        </p>
      </Kpi>
    </div>
  );
}

function Dashboard({ market, month }) {
  const { t } = useTranslation();
  const money = useMoney(market);
  const { data, error, isLoading, refetch } = useGetFinanceDashboardQuery({
    countryId: market.countryId,
    currencyCode: market.currencyCode,
    month,
  });
  if (isLoading) return <Spinner />;
  if (error) return <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />;
  const { current: c, previous: p } = data;
  const remaining = c.breakEvenOrders === null ? null : c.breakEvenOrders - c.orders;
  return (
    <div className="space-y-4">
      {(c.notices.itemsWithoutCost > 0 || c.notices.estimatedFees > 0) && (
        <p className="rounded-md bg-warn/10 p-3 text-sm text-ink">
          {[
            c.notices.itemsWithoutCost > 0 &&
              t('finance.notices.noCost', { count: c.notices.itemsWithoutCost }),
            c.notices.estimatedFees > 0 &&
              t('finance.notices.estimatedFees', { count: c.notices.estimatedFees }),
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t('finance.lines.netSales')} value={money(c.netSales)}>
          <Delta now={c.netSales} before={p.netSales} />
        </Kpi>
        <Kpi label={t('finance.lines.grossProfit')} value={money(c.grossProfit)}>
          <Delta now={c.grossProfit} before={p.grossProfit} />
        </Kpi>
        <Kpi label={t('finance.lines.opex')} value={money(c.opex)}>
          <Delta now={c.opex} before={p.opex} />
        </Kpi>
        <Kpi
          label={t('finance.lines.netProfit')}
          value={money(c.netProfit)}
          tone={big(c.netProfit) < 0n ? 'danger' : undefined}
        >
          <span className="text-xs text-subtle">
            {t('finance.lines.margin')} {pct(c.marginBp)}
          </span>
        </Kpi>
        <Kpi label={t('finance.lines.orders')} value={c.orders}>
          <span className="text-xs text-subtle">
            {t('finance.dashboard.perOrder', { amount: money(c.profitPerOrder) })}
          </span>
        </Kpi>
        <Kpi label={t('finance.lines.breakEven')} value={c.breakEvenOrders ?? '—'}>
          <span className="text-xs text-subtle">
            {remaining === null
              ? t('finance.dashboard.noBreakEven')
              : remaining > 0
                ? t('finance.dashboard.toGo', { count: remaining })
                : t('finance.dashboard.passed')}
          </span>
        </Kpi>
        <Kpi label={t('finance.lines.cogs')} value={money(c.cogs)}>
          <Delta now={c.cogs} before={p.cogs} />
        </Kpi>
        <Kpi label={t('finance.lines.fees')} value={money(c.fees)}>
          <Delta now={c.fees} before={p.fees} />
        </Kpi>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${card} lg:col-span-2`} aria-label={t('finance.dashboard.trend')}>
          <h2 className="mb-4 text-sm font-bold text-ink">{t('finance.dashboard.trend')}</h2>
          <Bars rows={data.trend} money={money} />
        </section>
        <section className={card} aria-label={t('finance.dashboard.expenses')}>
          <h2 className="mb-4 text-sm font-bold text-ink">{t('finance.dashboard.expenses')}</h2>
          <ul className="space-y-2 text-sm">
            {CATEGORIES.filter(
              (k) => big(c.expensesByCategory[k]) > 0n || big(p.expensesByCategory[k]) > 0n,
            ).map((k) => (
              <li key={k} className="flex items-baseline justify-between gap-2">
                <span className="text-ink">{t(`finance.categories.${k}`)}</span>
                <span className="ltr-text font-mono">
                  {money(c.expensesByCategory[k])}{' '}
                  <span className="text-xs text-subtle">({money(p.expensesByCategory[k])})</span>
                </span>
              </li>
            ))}
          </ul>
          {big(c.opex) === 0n && big(p.opex) === 0n && (
            <p className="text-sm text-subtle">{t('finance.dashboard.noExpenses')}</p>
          )}
        </section>
      </div>
      <BalanceCards balances={data.balances} money={money} />
    </div>
  );
}

function Period({ from, to, onChange }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label className="flex items-center gap-2">
        {t('finance.from')}
        <input
          type="month"
          value={from}
          max={to}
          onChange={(e) => onChange(e.target.value, to)}
          className={pillSelectClass}
        />
      </label>
      <label className="flex items-center gap-2">
        {t('finance.to')}
        <input
          type="month"
          value={to}
          min={from}
          onChange={(e) => onChange(from, e.target.value)}
          className={pillSelectClass}
        />
      </label>
    </div>
  );
}

const PNL_LINES = [
  'grossSales',
  'discounts',
  'sales',
  'refunds',
  'netSales',
  'cogs',
  'fees',
  'grossProfit',
  'opex',
  'netProfit',
];
const STRONG = new Set(['netSales', 'grossProfit', 'netProfit']);

function Pnl({ market, month }) {
  const { t } = useTranslation();
  const money = useMoney(market);
  const [range, setRange] = useState({ from: addMonths(month, -2), to: month });
  const { data, error, isFetching, refetch } = useGetPnlQuery({
    countryId: market.countryId,
    currencyCode: market.currencyCode,
    ...range,
  });
  const cell = 'ltr-text whitespace-nowrap px-3 py-2 text-end font-mono';
  return (
    <div className="space-y-4">
      <Period from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
      {error ? (
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      ) : !data ? (
        <Spinner />
      ) : (
        <div
          className={`overflow-x-auto rounded-lg border border-line/60 bg-surface shadow-card ${isFetching ? 'opacity-60' : ''}`}
        >
          <table className="min-w-full text-sm">
            <thead className="bg-canvas text-xs text-subtle">
              <tr>
                <th className="px-3 py-2 text-start">{t('finance.pnl.line')}</th>
                {data.months.map((m) => (
                  <th key={m.month} className="ltr-text px-3 py-2 text-end">
                    {m.month}
                  </th>
                ))}
                <th className="px-3 py-2 text-end">{t('finance.pnl.total')}</th>
              </tr>
            </thead>
            <tbody>
              {PNL_LINES.map((k) => (
                <tr
                  key={k}
                  className={`border-t border-line/60 ${STRONG.has(k) ? 'font-bold' : ''}`}
                >
                  <td className="px-3 py-2">{t(`finance.lines.${k}`)}</td>
                  {data.months.map((m) => (
                    <td
                      key={m.month}
                      className={`${cell} ${k === 'netProfit' && big(m[k]) < 0n ? 'text-danger' : ''}`}
                    >
                      {money(m[k])}
                    </td>
                  ))}
                  <td className={cell}>{money(data.total[k])}</td>
                </tr>
              ))}
              <tr className="border-t border-line/60">
                <td className="px-3 py-2">{t('finance.lines.margin')}</td>
                {data.months.map((m) => (
                  <td key={m.month} className={cell}>
                    {pct(m.marginBp)}
                  </td>
                ))}
                <td className={cell}>{pct(data.total.marginBp)}</td>
              </tr>
              <tr className="border-t border-line/60">
                <td className="px-3 py-2">{t('finance.lines.orders')}</td>
                {data.months.map((m) => (
                  <td key={m.month} className={cell}>
                    {m.orders}
                  </td>
                ))}
                <td className={cell}>{data.total.orders}</td>
              </tr>
              <tr className="border-t border-line/60">
                <td className="px-3 py-2">{t('finance.lines.breakEven')}</td>
                {data.months.map((m) => (
                  <td key={m.month} className={cell}>
                    {m.breakEvenOrders ?? '—'}
                  </td>
                ))}
                <td className={cell} />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Cashflow({ market, month }) {
  const { t } = useTranslation();
  const money = useMoney(market);
  const [range, setRange] = useState({ from: addMonths(month, -5), to: month });
  const params = { countryId: market.countryId, currencyCode: market.currencyCode };
  const flow = useGetCashflowQuery({ ...params, ...range });
  const bal = useGetBalancesQuery(params);
  const lines = ['cardIn', 'feesOut', 'expensesOut', 'net', 'walletSpent', 'walletCredited'];
  const cell = 'ltr-text whitespace-nowrap px-3 py-2 text-end font-mono';
  return (
    <div className="space-y-4">
      {bal.data && <BalanceCards balances={bal.data} money={money} />}
      <Period from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
      {!flow.data ? (
        <Spinner />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line/60 bg-surface shadow-card">
          <table className="min-w-full text-sm">
            <thead className="bg-canvas text-xs text-subtle">
              <tr>
                <th className="px-3 py-2 text-start">{t('finance.pnl.line')}</th>
                {flow.data.months.map((m) => (
                  <th key={m.month} className="ltr-text px-3 py-2 text-end">
                    {m.month}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((k) => (
                <tr
                  key={k}
                  className={`border-t border-line/60 ${k === 'net' ? 'font-bold' : ''} ${k.startsWith('wallet') ? 'text-subtle' : ''}`}
                >
                  <td className="px-3 py-2">{t(`finance.cash.${k}`)}</td>
                  {flow.data.months.map((m) => (
                    <td key={m.month} className={cell}>
                      {money(m[k])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line/60 px-3 py-2 text-xs text-subtle">
            {t('finance.cash.walletNote')}
          </p>
        </div>
      )}
    </div>
  );
}

function FeeRow({ fee }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const canWrite = useCan('finance:write');
  const [percent, setPercent] = useState((fee.cardFeeBp / 100).toFixed(2));
  const [fixed, setFixed] = useState(formatMinor(fee.cardFeeFixedMinor, fee.exponent));
  const [save, { isLoading }] = useSetFeeMutation();
  const submit = async () => {
    const bp = Math.round(Number(percent) * 100);
    const fixedMinor = toMinor(fixed, fee.exponent);
    if (!Number.isFinite(bp) || bp < 0 || bp > 2000 || fixedMinor === null) {
      dispatch(pushToast('error', t('finance.fees.invalid')));
      return;
    }
    const res = await save({
      countryId: fee.countryId,
      currencyCode: fee.currencyCode,
      cardFeeBp: bp,
      cardFeeFixedMinor: fixedMinor,
    });
    dispatch(
      res.error
        ? pushToast('error', errorMessage(t, getApiError(res.error)))
        : pushToast('success', t('finance.fees.saved')),
    );
  };
  return (
    <tr className="border-t border-line/60">
      <td className="px-3 py-2">
        {fee.countryName} · {fee.currencyCode}
      </td>
      <td className="px-3 py-2">
        <input
          aria-label={t('finance.fees.percent')}
          dir="ltr"
          disabled={!canWrite}
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          className={`${inputClass} w-24`}
        />
      </td>
      <td className="px-3 py-2">
        <input
          aria-label={t('finance.fees.fixed')}
          dir="ltr"
          disabled={!canWrite}
          value={fixed}
          onChange={(e) => setFixed(e.target.value)}
          className={`${inputClass} w-28`}
        />
      </td>
      <td className="px-3 py-2">
        {canWrite && (
          <Button variant="secondary" loading={isLoading} onClick={submit}>
            {t('common.save')}
          </Button>
        )}
      </td>
    </tr>
  );
}

function Settings({ month }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const canWrite = useCan('finance:write');
  const fees = useListFeesQuery();
  const locks = useListLocksQuery();
  const [lockInput, setLockInput] = useState(addMonths(month, -1));
  const [lock, { isLoading: locking }] = useLockMonthMutation();
  const [unlock] = useUnlockMonthMutation();
  const done = (res, ok) =>
    dispatch(
      res.error
        ? pushToast('error', errorMessage(t, getApiError(res.error)))
        : pushToast('success', ok),
    );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={card} aria-label={t('finance.fees.title')}>
        <h2 className="text-sm font-bold text-ink">{t('finance.fees.title')}</h2>
        <p className="mb-3 mt-1 text-xs text-subtle">{t('finance.fees.hint')}</p>
        {!fees.data ? (
          <Spinner />
        ) : (
          <table className="min-w-full text-sm">
            <thead className="text-xs text-subtle">
              <tr>
                <th className="px-3 py-2 text-start">{t('finance.market')}</th>
                <th className="px-3 py-2 text-start">{t('finance.fees.percent')}</th>
                <th className="px-3 py-2 text-start">{t('finance.fees.fixed')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {fees.data.map((f) => (
                <FeeRow key={`${f.countryId}:${f.currencyCode}`} fee={f} />
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className={card} aria-label={t('finance.locks.title')}>
        <h2 className="text-sm font-bold text-ink">{t('finance.locks.title')}</h2>
        <p className="mb-3 mt-1 text-xs text-subtle">{t('finance.locks.hint')}</p>
        {canWrite && (
          <div className="mb-3 flex gap-2">
            <input
              type="month"
              aria-label={t('finance.locks.month')}
              value={lockInput}
              onChange={(e) => setLockInput(e.target.value)}
              className={pillSelectClass}
            />
            <Button
              loading={locking}
              onClick={async () => done(await lock(lockInput), t('finance.locks.locked'))}
            >
              {t('finance.locks.lock')}
            </Button>
          </div>
        )}
        <ul className="divide-y divide-line/60">
          {(locks.data || []).map((l) => (
            <li key={l.month} className="flex items-center justify-between py-2 text-sm">
              <span className="ltr-text font-mono">{l.month}</span>
              {canWrite && (
                <button
                  type="button"
                  className="text-xs font-semibold text-danger hover:underline"
                  onClick={async () => done(await unlock(l.month), t('finance.locks.unlocked'))}
                >
                  {t('finance.locks.unlock')}
                </button>
              )}
            </li>
          ))}
          {locks.data && !locks.data.length && (
            <li className="py-2 text-sm text-subtle">{t('finance.locks.none')}</li>
          )}
        </ul>
      </section>
    </div>
  );
}

const TABS = ['dashboard', 'pnl', 'expenses', 'cashflow', 'settings'];

export default function FinancePage() {
  const { t } = useTranslation();
  const markets = useMarkets();
  const [params, setParams] = useSearchParams();
  const [marketKey, setMarketKey] = useState('');
  const [month, setMonth] = useState(thisMonth());
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'dashboard';
  const market = markets.find((m) => m.key === marketKey) || markets[0];
  const locks = useListLocksQuery();
  const locked = (locks.data || []).some((l) => l.month === month);

  return (
    <div className="space-y-4">
      <PageHeader title={t('finance.title')} subtitle={t('finance.subtitle')} />
      <div className="flex flex-wrap items-center gap-2">
        {market && (
          <select
            aria-label={t('finance.market')}
            value={market.key}
            onChange={(e) => setMarketKey(e.target.value)}
            className={pillSelectClass}
          >
            {markets.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        )}
        <input
          type="month"
          aria-label={t('finance.month')}
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className={pillSelectClass}
        />
        <StatusBadge tone={locked ? 'neutral' : 'success'}>
          {locked ? t('finance.locks.closed') : t('finance.locks.open')}
        </StatusBadge>
        <span className="text-xs text-subtle">{t('finance.noMixing')}</span>
      </div>
      <Tabs
        label={t('finance.title')}
        tabs={TABS.map((k) => ({ key: k, label: t(`finance.tabs.${k}`) }))}
        value={tab}
        onChange={(k) => setParams(k === 'dashboard' ? {} : { tab: k }, { replace: true })}
      />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {!market ? (
          <p className="text-sm text-subtle">{t('pricing.noMarkets')}</p>
        ) : (
          <>
            {tab === 'dashboard' && <Dashboard market={market} month={month} />}
            {tab === 'pnl' && <Pnl market={market} month={month} />}
            {tab === 'expenses' && <ExpensesTab market={market} month={month} />}
            {tab === 'cashflow' && <Cashflow market={market} month={month} />}
            {tab === 'settings' && <Settings month={month} />}
          </>
        )}
      </div>
    </div>
  );
}
