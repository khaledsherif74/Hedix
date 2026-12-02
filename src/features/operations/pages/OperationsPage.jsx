import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ErrorState from '../../../components/ErrorState';
import PageHeader from '../../../components/PageHeader';
import Spinner from '../../../components/Spinner';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import { ORDER_TONE, currencyExponent } from '../../orders/orderStatus';
import { useGetAlertsQuery } from '../../reports/api';

const REFRESH_MS = 30000;
const TONE = { critical: 'danger', warning: 'warning', info: 'neutral' };
const COUNT_COLOR = { critical: 'text-danger', warning: 'text-warn', info: 'text-ink' };

function Row({ to, children }) {
  return (
    <li>
      <Link
        to={to}
        className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
      >
        {children}
      </Link>
    </li>
  );
}

function GroupItems({ group, lang, countries }) {
  const { t } = useTranslation();
  const when = (v) => (v ? formatDateTime(v, lang) : t('operations.never'));
  if (group.key === 'machinesOffline')
    return group.items.map((m) => (
      <Row key={m.id} to={`/admin/machines/${m.id}`}>
        <span className="ltr-text font-mono text-xs font-semibold">{m.code}</span>
        <span>{m.name}</span>
        <span className="text-subtle">{m.locationName}</span>
        <span className="ms-auto text-xs text-subtle">
          {t('operations.lastHeartbeat', { time: when(m.lastHeartbeatAt) })}
        </span>
      </Row>
    ));
  if (group.key === 'slotsFaulted')
    return group.items.map((s) => (
      <Row key={s.id} to={`/admin/machines/${s.machineId}`}>
        <span className="ltr-text font-mono text-xs font-semibold">{s.machineCode}</span>
        <span className="ltr-text font-mono text-xs">{s.code}</span>
        <span className="ms-auto text-xs text-subtle">{when(s.updatedAt)}</span>
      </Row>
    ));
  return group.items.map((o) => (
    <Row key={o.id} to={`/admin/orders/${o.id}`}>
      <span className="ltr-text font-mono text-xs font-semibold">{o.code}</span>
      <StatusBadge tone={ORDER_TONE[o.status]}>{t(`orders.status.${o.status}`)}</StatusBadge>
      <span className="ltr-text font-mono text-xs">{o.machineCode}</span>
      <span className="ltr-text font-mono text-xs">
        {formatPrice(o.totalMinor, currencyExponent(countries, o.currencyCode), o.currencyCode)}
      </span>
      <span className="ltr-text text-subtle">{o.customerEmail}</span>
      <span className="ms-auto text-xs text-subtle">
        {group.key === 'reservationsExpiring'
          ? t('operations.windowEnds', { time: when(o.windowEndsAt) })
          : group.key === 'paidNotDispensed'
            ? t('operations.paidAt', { time: when(o.paidAt) })
            : when(o.updatedAt)}
      </span>
    </Row>
  ));
}

export default function OperationsPage() {
  const { t, i18n } = useTranslation();
  const countries = useCountryOptions();
  const { data, error, isLoading, refetch } = useGetAlertsQuery(undefined, {
    pollingInterval: REFRESH_MS,
  });

  const header = (
    <PageHeader
      title={t('operations.title')}
      subtitle={
        data
          ? t('operations.updated', { time: formatDateTime(data.generatedAt, i18n.language) })
          : t('operations.subtitle')
      }
    />
  );
  if (isLoading)
    return (
      <div className="space-y-4">
        {header}
        <Spinner />
      </div>
    );
  if (error)
    return (
      <div className="space-y-4">
        {header}
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      </div>
    );

  const groups = data.groups;
  const open = groups.filter((g) => g.count > 0);
  return (
    <div className="space-y-6">
      {header}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map((g) => (
          <a
            key={g.key}
            href={g.count ? `#alert-${g.key}` : undefined}
            className="rounded-lg border border-line/60 bg-surface p-4 shadow-card"
          >
            <p className="text-xs font-semibold text-subtle">{t(`operations.groups.${g.key}`)}</p>
            <p
              className={`mt-1 text-2xl font-extrabold ${g.count ? COUNT_COLOR[g.severity] : 'text-subtle'}`}
            >
              {g.count}
            </p>
          </a>
        ))}
      </div>
      {open.length === 0 ? (
        <p className="rounded-lg border border-line/60 bg-surface p-6 text-center text-sm text-subtle shadow-card">
          {t('operations.allClear')}
        </p>
      ) : (
        open.map((g) => (
          <section
            key={g.key}
            id={`alert-${g.key}`}
            className="overflow-hidden rounded-lg border border-line/60 bg-surface shadow-card"
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
              <h2 className="text-base font-bold text-ink">{t(`operations.groups.${g.key}`)}</h2>
              <StatusBadge tone={TONE[g.severity]}>
                {t(`operations.severity.${g.severity}`)}
              </StatusBadge>
              <span className="text-sm text-subtle">{t(`operations.hints.${g.key}`)}</span>
              {g.count > g.items.length && (
                <span className="ms-auto text-xs text-subtle">
                  {t('operations.showing', { shown: g.items.length, total: g.count })}
                </span>
              )}
            </div>
            <ul className="divide-y divide-line">
              <GroupItems group={g} lang={i18n.language} countries={countries.items} />
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
