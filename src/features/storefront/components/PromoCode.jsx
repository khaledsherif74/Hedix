import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { inputClass } from '../../../components/FormField';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { checkoutErrorKey } from '../orderRules';
import { useCheckPromoMutation } from '../storeApi';
import DiscountLines from './DiscountLines';

export default function PromoCode({ machineCode, variantId, email, currency, applied, onChange }) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [checkPromo, { isLoading }] = useCheckPromoMutation();

  const apply = async () => {
    setError('');
    if (!code.trim()) return;
    try {
      const quote = await checkPromo({
        machineCode,
        variantId,
        code: code.trim(),
        ...(email ? { email } : {}),
      }).unwrap();
      onChange(quote);
    } catch (err) {
      const apiError = getApiError(err);
      const key = checkoutErrorKey(apiError);
      setError(key ? t(key) : errorMessage(t, apiError));
    }
  };

  if (applied && applied.code) {
    return (
      <div className="space-y-2 rounded-lg bg-surface p-3 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ok">
            {t('store.promo.applied', { code: applied.code })}
          </p>
          <Button
            variant="ghost"
            onClick={() => {
              setCode('');
              onChange(null);
            }}
          >
            {t('store.promo.remove')}
          </Button>
        </div>
        <DiscountLines
          currency={currency}
          item={{
            listPriceMinor: applied.listMinor,
            priceMinor: applied.totalMinor,
            autoDiscountMinor: applied.autoDiscountMinor,
            autoPromotionName: applied.autoPromotionName,
            codeDiscountMinor: applied.codeDiscountMinor,
            promotionCode: applied.code,
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label htmlFor="promo-code" className="text-sm font-semibold text-ink">
        {t('store.promo.label')}
      </label>
      <div className="flex gap-2">
        <input
          id="promo-code"
          value={code}
          autoComplete="off"
          autoCapitalize="characters"
          onChange={(e) => {
            setCode(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              apply();
            }
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'promo-code-error' : undefined}
          className={`${inputClass} ltr-text uppercase`}
        />
        <Button variant="secondary" loading={isLoading} onClick={apply}>
          {t('store.promo.apply')}
        </Button>
      </div>
      {error && (
        <p id="promo-code-error" role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
