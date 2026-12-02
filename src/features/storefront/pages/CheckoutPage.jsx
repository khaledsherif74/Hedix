import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import FormField, { inputClass } from '../../../components/FormField';
import Splash from '../../../components/Splash';
import { errorMessage, getApiError } from '../../../utils/apiError';
import Price from '../components/Price';
import PickupTimeField from '../components/PickupTimeField';
import ProductImage from '../components/ProductImage';
import PromoCode from '../components/PromoCode';
import WalletCredit from '../components/WalletCredit';
import { zonedToUtc } from '../../../utils/zonedTime';
import {
  checkoutErrorKey,
  newIdempotencyKey,
  saveOrderToken,
  savePaymentOrder,
} from '../orderRules';
import { useGetMachinePageQuery, useStartCheckoutMutation } from '../storeApi';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const attributeText = (attributes) =>
  attributes && typeof attributes === 'object' ? Object.values(attributes).join(' · ') : '';

export default function CheckoutPage() {
  const { code, variantId } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const query = useGetMachinePageQuery({ code, locale: i18n.language });
  const [startCheckout, { isLoading: sending }] = useStartCheckoutMutation();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [failure, setFailure] = useState('');
  const [later, setLater] = useState(false);
  const [pickupLocal, setPickupLocal] = useState('');
  const [walletCode, setWalletCode] = useState(null);
  const [promo, setPromo] = useState(null);
  const attemptKey = useRef(newIdempotencyKey());

  const back = (
    <Link
      to={`/m/${encodeURIComponent(code)}`}
      className="inline-flex items-center gap-1 text-sm font-semibold text-brand"
    >
      <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
      {t('store.checkout.back')}
    </Link>
  );

  if (query.isLoading) return <Splash />;
  if (query.isError) {
    const err = getApiError(query.error);
    if (err && err.status === 404) {
      return (
        <div className="space-y-4">
          <EmptyState title={t('store.machine.notFound')} />
          <Link to="/" className="inline-block text-sm font-semibold text-brand">
            {t('store.machine.explore')}
          </Link>
        </div>
      );
    }
    return (
      <ErrorState message={errorMessage(t, err) || t('store.loadError')} onRetry={query.refetch} />
    );
  }

  const { machine, country, items } = query.data;
  const item = items.find((i) => i.variantId === variantId);
  const buyable = machine.purchasable && item && item.available > 0;

  const onEmail = (e) => {
    setEmail(e.target.value);
    setFieldError('');
    attemptKey.current = newIdempotencyKey();
  };

  const onPickup = (local) => {
    setPickupLocal(local);
    attemptKey.current = newIdempotencyKey();
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFailure('');
    const value = email.trim();
    if (!EMAIL.test(value)) {
      setFieldError(t('store.checkout.emailInvalid'));
      return;
    }
    const pickupAt = later ? zonedToUtc(pickupLocal, machine.timezone) : null;
    if (later && !pickupAt) {
      setFailure(t('store.checkout.errors.PICKUP_INVALID'));
      return;
    }
    try {
      const result = await startCheckout({
        idempotencyKey: attemptKey.current,
        machineCode: machine.code,
        variantId,
        email: value,
        locale: i18n.language,
        ...(pickupAt ? { pickupAt: pickupAt.toISOString() } : {}),
        ...(walletCode ? { walletCode } : {}),
        ...(promo ? { promoCode: promo.code } : {}),
      }).unwrap();
      const orderCode = result.order.code;
      if (result.accessToken) saveOrderToken(orderCode, result.accessToken);
      if (result.payment && result.payment.providerRef) {
        savePaymentOrder(result.payment.providerRef, orderCode);
      }
      navigate(`/orders/${encodeURIComponent(orderCode)}`);
    } catch (error) {
      const err = getApiError(error);
      if (err && err.fieldErrors.email) {
        setFieldError(t('store.checkout.emailInvalid'));
        return;
      }
      const key = checkoutErrorKey(err);
      setFailure(key ? t(key) : errorMessage(t, err));
      if (err && err.reason) query.refetch();
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {back}
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">
        {t('store.checkout.title')}
      </h1>

      {!item ? (
        <EmptyState title={t('store.checkout.gone')} />
      ) : (
        <section
          aria-label={t('store.checkout.summary')}
          className="flex gap-3 rounded-lg bg-surface p-3 shadow-card"
        >
          <ProductImage url={item.imageUrl} alt="" className="w-24 shrink-0" />
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold leading-snug text-ink">{item.name}</p>
            {attributeText(item.attributes) && (
              <p className="text-xs text-subtle">{attributeText(item.attributes)}</p>
            )}
            <Price
              minor={promo ? promo.totalMinor : item.priceMinor}
              listMinor={promo ? promo.listMinor : item.listPriceMinor}
              currency={country.currency}
              className="text-base"
            />
            <p className="text-xs text-subtle">
              {t('store.checkout.pickupAt', { location: machine.locationName })}{' '}
              <span className="ltr-text font-mono">{machine.code}</span>
            </p>
          </div>
        </section>
      )}

      {item && !buyable && (
        <p role="status" className="rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
          {machine.purchasable
            ? t('store.checkout.errors.SOLD_OUT')
            : t('store.machine.offlineNotice')}
        </p>
      )}

      {buyable && (
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <FormField
            id="checkout-email"
            label={t('store.checkout.email')}
            hint={t('store.checkout.emailHint')}
            error={fieldError}
            required
          >
            <input
              id="checkout-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={onEmail}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? 'checkout-email-error' : undefined}
              className={inputClass}
            />
          </FormField>
          <PickupTimeField
            timeZone={machine.timezone}
            rules={query.data.reservation}
            later={later}
            value={pickupLocal}
            onLater={(v) => {
              setLater(v);
              attemptKey.current = newIdempotencyKey();
            }}
            onChange={onPickup}
          />
          <PromoCode
            machineCode={machine.code}
            variantId={variantId}
            email={EMAIL.test(email.trim()) ? email.trim() : undefined}
            currency={country.currency}
            applied={promo}
            onChange={(p) => {
              setPromo(p);
              setWalletCode(null);
              attemptKey.current = newIdempotencyKey();
            }}
          />
          <WalletCredit
            key={promo ? promo.code : 'no-promo'}
            email={email.trim()}
            emailValid={EMAIL.test(email.trim())}
            currency={country.currency}
            priceMinor={promo ? promo.totalMinor : item.priceMinor}
            onReady={(c) => {
              setWalletCode(c);
              attemptKey.current = newIdempotencyKey();
            }}
          />
          <p className="text-xs text-subtle">
            {walletCode ? t('store.wallet.payNote') : t('store.checkout.holdNote')}
          </p>
          {failure && (
            <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
              {failure}
            </p>
          )}
          <Button type="submit" loading={sending} className="min-h-12 w-full">
            {walletCode ? t('store.wallet.submit') : t('store.checkout.submit')}
          </Button>
        </form>
      )}
    </div>
  );
}
