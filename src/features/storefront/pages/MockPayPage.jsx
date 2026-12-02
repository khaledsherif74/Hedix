import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import { errorMessage, getApiError } from '../../../utils/apiError';
import { loadPaymentOrder } from '../orderRules';
import { useMockPayMutation } from '../storeApi';

export default function MockPayPage() {
  const { providerRef } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mockPay, { isLoading }] = useMockPayMutation();
  const [outcome, setOutcome] = useState(null);
  const [error, setError] = useState(null);
  const orderCode = loadPaymentOrder(providerRef);

  const send = async (choice) => {
    setOutcome(choice);
    setError(null);
    try {
      await mockPay({ providerRef, outcome: choice }).unwrap();
      if (orderCode) navigate(`/orders/${encodeURIComponent(orderCode)}`, { replace: true });
      else setOutcome(`${choice}-done`);
    } catch (e) {
      setError(getApiError(e));
      setOutcome(null);
    }
  };

  if (error && error.status === 404) {
    return <EmptyState title={t('store.pay.unavailable')} />;
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">{t('store.pay.title')}</h1>
      <p role="note" className="rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
        {t('store.pay.testNotice')}
      </p>
      <p className="ltr-text font-mono text-xs text-subtle">{providerRef}</p>

      {outcome === 'success-done' || outcome === 'fail-done' ? (
        <p role="status" className="text-sm text-ink">
          {t('store.pay.sent')}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <Button
            className="min-h-12"
            loading={isLoading && outcome === 'success'}
            disabled={isLoading}
            onClick={() => send('success')}
          >
            {t('store.pay.pay')}
          </Button>
          <Button
            variant="secondary"
            className="min-h-12"
            loading={isLoading && outcome === 'fail'}
            disabled={isLoading}
            onClick={() => send('fail')}
          >
            {t('store.pay.fail')}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {errorMessage(t, error)}
        </p>
      )}
      {orderCode && (
        <Link
          to={`/orders/${encodeURIComponent(orderCode)}`}
          className="inline-block text-sm font-semibold text-brand"
        >
          {t('store.pay.backToOrder')}
        </Link>
      )}
    </div>
  );
}
