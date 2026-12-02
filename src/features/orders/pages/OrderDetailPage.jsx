import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import ReasonDialog from '../../machines/components/ReasonDialog';
import Section from '../../machines/components/Section';
import { useGetOrderQuery, useRefundOrderMutation, useReviewOrderMutation } from '../api';
import {
  COMMAND_TONE,
  ORDER_TONE,
  PAYMENT_TONE,
  currencyExponent,
  reviewOutcomes,
} from '../orderStatus';

const eventDetail = (data) =>
  data && typeof data === 'object' && Object.keys(data).length > 0 ? JSON.stringify(data) : '';

export default function OrderDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { data: o, error, isLoading, refetch } = useGetOrderQuery(id);
  const countries = useCountryOptions();
  const [review, { isLoading: reviewing }] = useReviewOrderMutation();
  const [refund, { isLoading: refunding }] = useRefundOrderMutation();
  const [deciding, setDeciding] = useState(null);
  const [reviewError, setReviewError] = useState('');

  const back = (
    <Link
      to="/admin/orders"
      className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
    >
      <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
      {t('orders.detail.back')}
    </Link>
  );
  if (error) {
    return (
      <div className="space-y-4">
        {back}
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      </div>
    );
  }
  if (isLoading || !o) return <Splash />;

  const when = (v) => (v ? formatDateTime(v, i18n.language) : '—');
  const money = (minor, code) => formatPrice(minor, currencyExponent(countries.items, code), code);
  const status = (s) => t(`orders.status.${s}`, { defaultValue: s });

  const itemColumns = [
    { key: 'product', header: t('orders.items.product'), render: (i) => i.productName },
    {
      key: 'sku',
      header: t('orders.items.sku'),
      render: (i) => <span className="ltr-text font-mono text-xs">{i.sku}</span>,
    },
    {
      key: 'box',
      header: t('orders.items.box'),
      render: (i) => (
        <span className="ltr-text font-mono text-xs">
          {i.machineCode} / {i.slotCode}
        </span>
      ),
    },
    {
      key: 'price',
      header: t('orders.items.price'),
      render: (i) => (
        <span className="ltr-text font-mono text-xs">
          {money(i.priceMinor, i.currencyCode)}
          {i.listPriceMinor && String(i.listPriceMinor) !== String(i.priceMinor) && (
            <span className="block text-subtle">
              {t('orders.items.discounted', {
                list: money(i.listPriceMinor, i.currencyCode),
                names: [i.autoPromotionName, i.promotionCode].filter(Boolean).join(' + '),
              })}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'hold',
      header: t('orders.items.hold'),
      render: (i) =>
        i.holding ? (
          <StatusBadge tone="warning">{t('orders.items.holding')}</StatusBadge>
        ) : (
          <span className="text-sm text-subtle">
            {t('orders.items.released', { when: when(i.releasedAt) })}
            {i.releaseReason ? ` · ${status(i.releaseReason)}` : ''}
          </span>
        ),
    },
  ];

  const commandColumns = [
    {
      key: 'id',
      header: t('orders.commands.command'),
      render: (c) => <span className="ltr-text font-mono text-xs">{c.commandId}</span>,
    },
    {
      key: 'box',
      header: t('orders.items.box'),
      render: (c) => (
        <span className="ltr-text font-mono text-xs">
          {c.slotCode} / {c.outputChannel}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('orders.commands.status'),
      render: (c) => (
        <StatusBadge tone={COMMAND_TONE[c.status]}>
          {t(`orders.commandStatus.${c.status}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'last',
      header: t('orders.commands.lastEvent'),
      render: (c) => (
        <span className="text-xs text-subtle">
          {[c.lastEvent, c.failureReason].filter(Boolean).join(' · ')}
        </span>
      ),
    },
    { key: 'sent', header: t('orders.commands.sent'), render: (c) => when(c.sentAt) },
    { key: 'done', header: t('orders.commands.completed'), render: (c) => when(c.completedAt) },
  ];

  const outcomes = reviewOutcomes(o);
  const decide = async (note) => {
    setReviewError('');
    try {
      if (deciding === 'REFUND') await refund({ id: o.id, note }).unwrap();
      else await review({ id: o.id, outcome: deciding, note }).unwrap();
      setDeciding(null);
    } catch (e) {
      setReviewError(errorMessage(t, getApiError(e)));
    }
  };

  const paymentColumns = [
    { key: 'provider', header: t('orders.payments.provider'), render: (p) => p.provider },
    {
      key: 'ref',
      header: t('orders.payments.reference'),
      render: (p) => <span className="ltr-text font-mono text-xs">{p.providerRef}</span>,
    },
    {
      key: 'status',
      header: t('orders.payments.status'),
      render: (p) => (
        <StatusBadge tone={PAYMENT_TONE[p.status]}>
          {t(`orders.paymentStatus.${p.status}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'amount',
      header: t('orders.payments.amount'),
      render: (p) => (
        <span className="ltr-text font-mono text-xs">{money(p.amountMinor, p.currencyCode)}</span>
      ),
    },
    { key: 'created', header: t('orders.payments.created'), render: (p) => when(p.createdAt) },
    { key: 'captured', header: t('orders.payments.captured'), render: (p) => when(p.capturedAt) },
  ];

  return (
    <div className="space-y-4">
      {back}
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
          <span className="ltr-text font-mono">{o.code}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={ORDER_TONE[o.status]}>{status(o.status)}</StatusBadge>
          <span className="ltr-text font-mono text-sm font-semibold text-ink">
            {money(o.totalMinor, o.currencyCode)}
          </span>
        </div>
      </div>

      <Section>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-subtle">{t('orders.detail.customer')}</dt>
            <dd className="ltr-text text-sm text-ink">{o.customer.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('orders.detail.machine')}</dt>
            <dd className="text-sm text-ink">
              <span className="ltr-text font-mono">{o.machine.code}</span> ·{' '}
              {o.machine.locationName}
              {o.machine.city ? ` · ${o.machine.city}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('orders.detail.created')}</dt>
            <dd className="text-sm text-ink">{when(o.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('orders.detail.paid')}</dt>
            <dd className="text-sm text-ink">{when(o.paidAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('orders.detail.holdUntil')}</dt>
            <dd className="text-sm text-ink">{when(o.holdExpiresAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('orders.detail.language')}</dt>
            <dd className="ltr-text text-sm text-ink">{o.locale || '—'}</dd>
          </div>
          {o.reservation && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-subtle">{t('orders.detail.reservation')}</dt>
              <dd className="text-sm text-ink">
                {when(o.reservation.pickupAt)} – {when(o.reservation.windowEndsAt)} ·{' '}
                {t(`orders.reservationStatus.${o.reservation.status}`)}
              </dd>
            </div>
          )}
        </dl>
      </Section>

      {o.refund && (
        <Section title={t('orders.detail.refund')}>
          <p className="text-sm text-ink">
            <span className="ltr-text font-mono font-semibold">
              {money(o.refund.amountMinor, o.refund.currencyCode)}
            </span>{' '}
            · {t(`orders.refund.method.${o.refund.method}`)} ·{' '}
            {t(`orders.refund.reason.${o.refund.reason}`, { defaultValue: o.refund.reason })} ·{' '}
            {when(o.refund.createdAt)}
          </p>
        </Section>
      )}
      {o.status === 'REFUND_PENDING' && (
        <Can permission="orders:refund">
          <Section title={t('orders.refund.title')}>
            <p className="text-sm text-subtle">{t('orders.refund.help')}</p>
            <Button onClick={() => setDeciding('REFUND')}>{t('orders.refund.action')}</Button>
          </Section>
        </Can>
      )}

      <Section title={t('orders.detail.items')}>
        <DataTable columns={itemColumns} rows={o.items} emptyTitle={t('orders.detail.none')} />
      </Section>

      <Section title={t('orders.detail.payments')}>
        <DataTable
          columns={paymentColumns}
          rows={o.payments}
          emptyTitle={t('orders.detail.none')}
        />
      </Section>

      {outcomes.length > 0 && (
        <Can permission="orders:review">
          <Section title={t('orders.review.title')}>
            <p className="text-sm text-subtle">{t('orders.review.help')}</p>
            <div className="flex flex-wrap gap-2">
              {outcomes.map((outcome) => (
                <Button
                  key={outcome}
                  variant={outcome === 'FULFILLED' ? 'secondary' : 'primary'}
                  onClick={() => setDeciding(outcome)}
                >
                  {t(`orders.review.${outcome}`)}
                </Button>
              ))}
            </div>
          </Section>
        </Can>
      )}
      {deciding && (
        <ReasonDialog
          title={deciding === 'REFUND' ? t('orders.refund.action') : t(`orders.review.${deciding}`)}
          message={
            deciding === 'REFUND'
              ? t('orders.refund.confirm')
              : t(`orders.review.confirm.${deciding}`)
          }
          confirmLabel={t('orders.review.save')}
          loading={reviewing || refunding}
          problems={reviewError ? [reviewError] : []}
          onConfirm={decide}
          onCancel={() => {
            setDeciding(null);
            setReviewError('');
          }}
        />
      )}

      <Section title={t('orders.detail.release')}>
        <DataTable
          columns={commandColumns}
          rows={o.commands || []}
          emptyTitle={t('orders.detail.none')}
        />
      </Section>

      <Section title={t('orders.detail.timeline')}>
        {o.events.length === 0 ? (
          <p className="text-sm text-subtle">{t('orders.detail.none')}</p>
        ) : (
          <ol className="space-y-2">
            {o.events.map((e) => (
              <li key={e.id} className="rounded-md border border-line px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {t(`orders.events.${e.type}`, { defaultValue: e.type })}
                  </span>
                  <span className="text-xs text-subtle">{when(e.createdAt)}</span>
                </div>
                {(e.fromStatus || e.toStatus) && (
                  <p className="flex items-center gap-1 text-xs text-subtle">
                    {e.fromStatus ? status(e.fromStatus) : '—'}
                    <ArrowRight size={12} className="rtl:rotate-180" aria-hidden="true" />
                    {e.toStatus ? status(e.toStatus) : '—'}
                  </p>
                )}
                {eventDetail(e.data) && (
                  <code dir="ltr" className="mt-1 block break-all text-xs text-subtle">
                    {eventDetail(e.data)}
                  </code>
                )}
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
}
