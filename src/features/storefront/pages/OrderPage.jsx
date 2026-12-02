import BoxTile from '../components/BoxTile';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import { errorMessage, getApiError } from '../../../utils/apiError';
import { ORDER_TONE } from '../../orders/orderStatus';
import DiscountLines from '../components/DiscountLines';
import Price from '../components/Price';
import ReservationWindow from '../components/ReservationWindow';
import { formatPrice } from '../../../utils/money';
import {
  STEPS,
  canPay,
  exponentOf,
  formatCountdown,
  internalPath,
  isWaiting,
  loadOrderToken,
  saveOrderToken,
  secondsLeft,
  stepIndex,
} from '../orderRules';
import { useGetOrderQuery } from '../storeApi';
import { useStore } from '../storeContext';

function Countdown({ until }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = secondsLeft(until, now);
  return (
    <p className="text-sm text-subtle" role="timer" aria-live="off">
      {left > 0 ? (
        <>
          {t('store.order.holdLeft')}{' '}
          <span className="ltr-text font-mono text-base font-semibold text-ink">
            {formatCountdown(left)}
          </span>
        </>
      ) : (
        t('store.order.holdEnding')
      )}
    </p>
  );
}

function Steps({ status }) {
  const { t } = useTranslation();
  const current = stepIndex(status);
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label={t('store.order.progress')}>
      {STEPS.map((step, i) => {
        const done = i < current || (i === current && i === STEPS.length - 1);
        const active = i === current;
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className={`flex flex-col items-center gap-1.5 rounded-lg px-2 py-3 text-center text-xs font-semibold ${
              active ? 'bg-ink text-surface' : done ? 'bg-ok/10 text-ok' : 'bg-surface text-subtle'
            }`}
          >
            {done ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <span aria-hidden="true" className="ltr-text font-mono">
                {i + 1}
              </span>
            )}
            {t(`store.order.steps.${step}`)}
          </li>
        );
      })}
    </ol>
  );
}

function PayLink({ url }) {
  const { t } = useTranslation();
  const path = internalPath(url);
  const className =
    'flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-5 text-sm font-semibold text-brand-ink hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50';
  return path ? (
    <Link to={path} className={className}>
      {t('store.order.payNow')}
    </Link>
  ) : (
    <a href={url} className={className}>
      {t('store.order.payNow')}
    </a>
  );
}

function textKey(order) {
  if (order.status === 'REFUNDED') {
    return order.refund && order.refund.reason === 'RESERVATION_EXPIRED'
      ? 'REFUNDED_EXPIRED'
      : 'REFUNDED';
  }
  if (order.status === 'READY_FOR_PICKUP' && order.reservation) return 'RESERVED';
  return order.status;
}

export default function OrderPage() {
  const { code } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const linkToken = searchParams.get('t');
  const { countries } = useStore();
  const [token] = useState(() => {
    if (linkToken) saveOrderToken(code, linkToken);
    return linkToken || loadOrderToken(code);
  });

  useEffect(() => {
    if (linkToken) navigate(`/orders/${encodeURIComponent(code)}`, { replace: true });
  }, [linkToken, code, navigate]);

  const [poll, setPoll] = useState(0);
  const query = useGetOrderQuery({ code, token }, { skip: !token, pollingInterval: poll });
  const order = query.data;
  const waiting = Boolean(order && isWaiting(order.status));
  useEffect(() => setPoll(waiting ? 5000 : 0), [waiting]);

  if (!token) {
    return <EmptyState title={t('store.order.noToken')} hint={t('store.order.noTokenHint')} />;
  }
  if (query.isLoading) return <Splash />;
  if (query.isError && !order) {
    const err = getApiError(query.error);
    if (err && err.status === 404) {
      return <EmptyState title={t('store.order.notFound')} hint={t('store.order.noTokenHint')} />;
    }
    return (
      <ErrorState message={errorMessage(t, err) || t('store.loadError')} onRetry={query.refetch} />
    );
  }

  const currency = {
    code: order.currencyCode,
    exponent: exponentOf(countries, order.currencyCode),
  };
  const holding = order.status === 'HOLD_ACTIVE' || order.status === 'PAYMENT_PENDING';
  const ready = order.status === 'READY_FOR_PICKUP';

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <section className="space-y-2">
        <span className="ltr-text font-mono text-xs text-subtle">{order.code}</span>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          {t(`store.order.title.${order.status}`, { defaultValue: t('store.order.title.other') })}
        </h1>
        <StatusBadge tone={ORDER_TONE[order.status] || 'neutral'}>
          {t(`orders.status.${order.status}`)}
        </StatusBadge>
      </section>

      {stepIndex(order.status) >= 0 && <Steps status={order.status} />}

      <p role="status" className="text-sm text-ink">
        {t(`store.order.text.${textKey(order)}`, {
          defaultValue: t('store.order.text.other'),
          box: order.item ? order.item.boxCode : '',
          location: order.machine.locationName,
          amount: order.refund
            ? formatPrice(order.refund.amountMinor, currency.exponent, order.refund.currencyCode)
            : '',
        })}
      </p>

      {order.reservation && (
        <ReservationWindow reservation={order.reservation} timeZone={order.machine.timezone} />
      )}
      {holding && order.holdExpiresAt && <Countdown until={order.holdExpiresAt} />}
      {canPay(order) && <PayLink url={order.payment.checkoutUrl} />}

      {order.item && (
        <section
          aria-label={t('store.order.summary')}
          className="space-y-3 rounded-lg bg-surface p-4 shadow-card"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm font-semibold text-ink">{order.item.productName}</span>
            <Price minor={order.totalMinor} currency={currency} className="text-sm" />
          </div>
          <DiscountLines item={order.item} currency={currency} />
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-subtle">{t('store.order.machine')}</dt>
              <dd className="text-ink">
                {order.machine.locationName}
                {order.machine.city ? ` · ${order.machine.city}` : ''}
                <span className="block ltr-text font-mono text-xs text-subtle">
                  {order.machine.code}
                </span>
              </dd>
            </div>
            {ready && order.item.boxCode && (
              <div>
                <dt className="text-xs text-subtle">{t('store.order.box')}</dt>
                <dd className="mt-1">
                  <BoxTile code={order.item.boxCode} size="sm" />
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-subtle">{t('store.order.email')}</dt>
              <dd className="ltr-text text-ink">{order.email}</dd>
            </div>
          </dl>
        </section>
      )}

      <Link
        to={`/m/${encodeURIComponent(order.machine.code)}`}
        className="inline-block text-sm font-semibold text-brand"
      >
        {t('store.order.backToMachine')}
      </Link>
    </div>
  );
}
