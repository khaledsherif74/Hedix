import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import Splash from '../../../components/Splash';
import LanguageChoice from '../../../components/LanguageChoice';
import { errorMessage, getApiError } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import BoxTile from '../components/BoxTile';
import { loadCustomerToken, saveCustomerToken } from '../customerSession';
import { exponentOf, saveOrderToken } from '../orderRules';
import {
  useGetAccountQuery,
  useOpenAccountOrderMutation,
  useRequestAccountCodeMutation,
  useSignInAccountMutation,
  useSignOutAccountMutation,
  useUpdateAccountMutation,
} from '../storeApi';
import { useStore } from '../storeContext';

const panel = 'rounded-lg border border-line bg-surface p-5';
const OPEN = ['READY_FOR_PICKUP', 'RELEASING', 'HOLD_ACTIVE', 'PAYMENT_PENDING'];

function LanguagePanel({ token }) {
  const { t } = useTranslation();
  const [update] = useUpdateAccountMutation();
  return (
    <section className={panel} aria-labelledby="lang-title">
      <h2 id="lang-title" className="mb-3 text-base font-bold text-ink">
        {t('store.account.language')}
      </h2>
      {/* emails follow the language too when the shopper is signed in */}
      <LanguageChoice
        labelledBy="lang-title"
        onChange={(code) => token && update({ token, locale: code })}
      />
    </section>
  );
}

// 10a: the country choice moved here from the store navbar, next to the language.
function CountryPanel() {
  const { t } = useTranslation();
  const { country, countries, setCountry } = useStore();
  if (countries.length < 2) return null;
  return (
    <section className={panel}>
      <FormField id="store-country" label={t('store.country.label')}>
        <select
          id="store-country"
          value={country || ''}
          onChange={(e) => setCountry(e.target.value)}
          className={inputClass}
        >
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </FormField>
    </section>
  );
}

function SignIn({ onSignedIn }) {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [requestCode, { isLoading: sending }] = useRequestAccountCodeMutation();
  const [signIn, { isLoading: signing }] = useSignInAccountMutation();

  const send = async (e) => {
    e.preventDefault();
    setError('');
    const res = await requestCode({ email: email.trim(), locale: i18n.language });
    if (res.error) return setError(errorMessage(t, getApiError(res.error)));
    return setSent(true);
  };
  const verify = async (e) => {
    e.preventDefault();
    setError('');
    const res = await signIn({ email: email.trim(), code: code.trim() });
    if (res.error) return setError(t('store.account.badCode'));
    return onSignedIn(res.data.token);
  };

  return (
    <section className={panel} aria-labelledby="signin-title">
      <h2 id="signin-title" className="text-base font-bold text-ink">
        {t('store.account.signInTitle')}
      </h2>
      <p className="mt-1 text-sm text-subtle">{t('store.account.signInHelp')}</p>
      {!sent ? (
        <form onSubmit={send} noValidate className="mt-4 space-y-3">
          <FormField id="acc-email" label={t('store.account.email')} error={error}>
            <input
              id="acc-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </FormField>
          <Button
            type="submit"
            loading={sending}
            disabled={!email.includes('@')}
            className="w-full"
          >
            {t('store.account.sendCode')}
          </Button>
        </form>
      ) : (
        <form onSubmit={verify} noValidate className="mt-4 space-y-3">
          <p role="status" className="text-sm text-ink">
            {t('store.account.codeSent', { email: email.trim() })}
          </p>
          <FormField id="acc-code" label={t('store.account.code')} error={error}>
            <input
              id="acc-code"
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${inputClass} tracking-[0.4em]`}
            />
          </FormField>
          <Button type="submit" loading={signing} disabled={code.length !== 6} className="w-full">
            {t('store.account.signIn')}
          </Button>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setCode('');
            }}
            className="w-full text-sm font-semibold text-brand"
          >
            {t('store.account.otherEmail')}
          </button>
        </form>
      )}
    </section>
  );
}

function Profile({ token, onSignedOut }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { countries } = useStore();
  const { data, error, isLoading } = useGetAccountQuery(token);
  const [openOrder] = useOpenAccountOrderMutation();
  const [signOut] = useSignOutAccountMutation();
  // the session expired or was ended elsewhere: back to the sign-in form
  useEffect(() => {
    if (error) onSignedOut();
  }, [error, onSignedOut]);
  if (isLoading || error) return <Splash />;
  const money = (minor, currency) => formatPrice(minor, exponentOf(countries, currency), currency);
  const date = (d) =>
    new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, { dateStyle: 'medium' }).format(
      new Date(d),
    );
  const open = async (code) => {
    const res = await openOrder({ token, code });
    if (res.data) {
      saveOrderToken(code, res.data.token);
      navigate(`/orders/${code}`);
    }
  };

  return (
    <>
      <section className={panel} aria-labelledby="me-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="me-title" className="text-base font-bold text-ink">
              {t('store.account.signedInAs')}
            </h2>
            <p className="ltr-text truncate text-sm text-subtle">{data.email}</p>
          </div>
          <Button
            variant="secondary"
            onClick={async () => {
              await signOut(token);
              onSignedOut();
            }}
          >
            {t('store.account.signOut')}
          </Button>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {data.wallets.length ? (
            data.wallets.map((w) => (
              <div key={w.currencyCode} className="rounded-md bg-brand-soft p-3">
                <p className="text-xs text-subtle">{t('store.account.credit')}</p>
                <p className="ltr-text text-xl font-extrabold text-ink">
                  {money(w.balanceMinor, w.currencyCode)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-subtle">{t('store.account.noCredit')}</p>
          )}
        </div>
      </section>

      <section aria-labelledby="orders-title" className="space-y-3">
        <h2 id="orders-title" className="text-lg font-bold text-ink">
          {t('store.account.orders')}
        </h2>
        {!data.orders.length && (
          <p className="text-sm text-subtle">{t('store.account.noOrders')}</p>
        )}
        <ul className="space-y-2">
          {data.orders.map((o) => (
            <li key={o.code}>
              <button
                type="button"
                onClick={() => open(o.code)}
                className="flex w-full items-center gap-4 rounded-md border border-line bg-surface p-3 text-start hover:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
              >
                {o.slotCode && OPEN.includes(o.status) ? (
                  <BoxTile code={o.slotCode} size="sm" />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {o.productName || o.code}
                  </span>
                  <span className="block text-xs text-subtle">
                    {o.locationName}, {date(o.createdAt)}
                  </span>
                  <span
                    className={`mt-1 inline-block text-xs font-semibold ${
                      OPEN.includes(o.status) ? 'text-brand' : 'text-subtle'
                    }`}
                  >
                    {t(`store.order.title.${o.status}`, {
                      defaultValue: t('store.order.title.other'),
                    })}
                  </span>
                </span>
                <span className="ltr-text shrink-0 text-sm font-semibold text-ink">
                  {money(o.totalMinor, o.currencyCode)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function AccountPage() {
  const { t } = useTranslation();
  const [token, setToken] = useState(loadCustomerToken);
  const set = useCallback((value) => {
    saveCustomerToken(value);
    setToken(value);
  }, []);
  const clear = useCallback(() => set(''), [set]);
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">
        {t('store.account.title')}
      </h1>
      <LanguagePanel token={token} />
      <CountryPanel />
      {token ? <Profile token={token} onSignedOut={clear} /> : <SignIn onSignedIn={set} />}
    </div>
  );
}
