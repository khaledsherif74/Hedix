import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import Section from '../../machines/components/Section';
import { useGetWalletQuery } from '../api';
import { currencyExponent } from '../orderStatus';

export default function WalletDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { data: w, error, isLoading, refetch } = useGetWalletQuery(id);
  const countries = useCountryOptions();

  const back = (
    <Link
      to="/admin/wallets"
      className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
    >
      <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
      {t('wallets.back')}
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
  if (isLoading || !w) return <Splash />;

  const money = (minor) =>
    formatPrice(minor, currencyExponent(countries.items, w.currencyCode), w.currencyCode);
  const columns = [
    {
      key: 'at',
      header: t('wallets.ledger.time'),
      render: (x) => formatDateTime(x.createdAt, i18n.language),
    },
    {
      key: 'kind',
      header: t('wallets.ledger.kind'),
      render: (x) => (
        <StatusBadge tone={x.kind === 'REFUND_CREDIT' ? 'success' : 'neutral'}>
          {t(`wallets.kind.${x.kind}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'amount',
      header: t('wallets.ledger.amount'),
      render: (x) => <span className="ltr-text font-mono text-xs">{money(x.amountMinor)}</span>,
    },
    {
      key: 'after',
      header: t('wallets.ledger.after'),
      render: (x) => (
        <span className="ltr-text font-mono text-xs">{money(x.balanceAfterMinor)}</span>
      ),
    },
    {
      key: 'order',
      header: t('wallets.ledger.order'),
      render: (x) => (
        <Link
          to={`/admin/orders/${x.orderId}`}
          className="ltr-text font-mono text-xs text-brand hover:underline"
        >
          {x.orderCode}
        </Link>
      ),
    },
    { key: 'note', header: t('wallets.ledger.note'), render: (x) => x.note || '' },
  ];

  return (
    <div className="space-y-4">
      {back}
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
          <span className="ltr-text">{w.customerEmail}</span>
        </h1>
        <p className="ltr-text font-mono text-lg font-semibold text-ink">{money(w.balanceMinor)}</p>
      </div>
      <Section title={t('wallets.ledger.title')}>
        <DataTable columns={columns} rows={w.transactions} emptyTitle={t('orders.detail.none')} />
      </Section>
    </div>
  );
}
