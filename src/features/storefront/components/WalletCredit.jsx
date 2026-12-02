import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { inputClass } from '../../../components/FormField';
import { errorMessage, getApiError } from '../../../utils/apiError';
import Price from './Price';
import { useCheckWalletMutation, useRequestWalletCodeMutation } from '../storeApi';

export default function WalletCredit({ email, emailValid, currency, priceMinor, onReady }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [balance, setBalance] = useState(null);
  const [error, setError] = useState('');
  const [requestCode, { isLoading: sending }] = useRequestWalletCodeMutation();
  const [check, { isLoading: checking }] = useCheckWalletMutation();

  const reset = () => {
    setSent(false);
    setCode('');
    setBalance(null);
    setError('');
    onReady(null);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-semibold text-brand hover:underline"
      >
        {t('store.wallet.use')}
      </button>
    );
  }

  const send = async () => {
    setError('');
    if (!emailValid) {
      setError(t('store.checkout.emailInvalid'));
      return;
    }
    try {
      await requestCode({ email, locale: i18n.language }).unwrap();
      setSent(true);
    } catch (e) {
      setError(errorMessage(t, getApiError(e)));
    }
  };

  const verify = async () => {
    setError('');
    try {
      const res = await check({ email, code }).unwrap();
      const mine = res.items.find((b) => b.currencyCode === currency.code);
      const minor = mine ? BigInt(mine.balanceMinor) : 0n;
      setBalance(minor);
      onReady(minor >= BigInt(priceMinor) ? code : null);
    } catch (e) {
      const err = getApiError(e);
      setError(
        err && err.reason === 'WALLET_CODE_INVALID'
          ? t('store.checkout.errors.WALLET_CODE_INVALID')
          : errorMessage(t, err),
      );
    }
  };

  return (
    <section
      aria-label={t('store.wallet.title')}
      className="space-y-3 rounded-lg bg-surface p-4 shadow-card"
    >
      <p className="text-sm font-semibold text-ink">{t('store.wallet.title')}</p>
      {!sent ? (
        <>
          <p className="text-xs text-subtle">{t('store.wallet.sendHelp')}</p>
          <Button variant="secondary" loading={sending} onClick={send}>
            {t('store.wallet.send')}
          </Button>
        </>
      ) : balance === null ? (
        <div className="space-y-2">
          <label htmlFor="wallet-code" className="block text-sm text-ink">
            {t('store.wallet.code')}
          </label>
          <div className="flex gap-2">
            <input
              id="wallet-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${inputClass} ltr-text font-mono tracking-widest`}
            />
            <Button loading={checking} disabled={code.length !== 6} onClick={verify}>
              {t('store.wallet.check')}
            </Button>
          </div>
          <p className="text-xs text-subtle">{t('store.wallet.codeHelp')}</p>
        </div>
      ) : (
        <div className="space-y-2" role="status">
          <p className="text-sm text-ink">
            {t('store.wallet.balance')}{' '}
            <Price minor={String(balance)} currency={currency} className="text-sm" />
          </p>
          <p className={`text-sm ${balance >= BigInt(priceMinor) ? 'text-ok' : 'text-warn'}`}>
            {balance >= BigInt(priceMinor) ? t('store.wallet.covers') : t('store.wallet.notEnough')}
          </p>
          <button type="button" onClick={reset} className="text-xs font-semibold text-brand">
            {t('store.wallet.again')}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
