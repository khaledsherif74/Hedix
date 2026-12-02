import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { pushToast } from '../../ui/uiSlice';
import { useApplyPricingMutation } from '../api';

const SHOWN = 25;
const toWire = (v) => (v === null || v === undefined ? null : String(v));

// Preview -> acknowledge -> apply. The server re-checks every old value (STALE_PREVIEW) and the
// below-cost acknowledgement.
export default function ReviewChanges({ market, result, source, onDone, onBack }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [ack, setAck] = useState(false);
  const [apply, { isLoading }] = useApplyPricingMutation();
  const money = (v) =>
    v === null || v === undefined ? '—' : formatPrice(v, market.exponent, market.currencyCode);
  const { changes, unchanged, skipped = {}, belowCost, errors = [] } = result;

  const submit = async () => {
    const res = await apply({
      countryId: market.countryId,
      currencyCode: market.currencyCode,
      source,
      acknowledgeBelowCost: ack,
      changes: changes.map((c) => ({
        variantId: c.variantId,
        expectedPriceMinor: toWire(c.oldPriceMinor),
        expectedCostMinor: toWire(c.oldCostMinor),
        newPriceMinor: toWire(c.newPriceMinor),
        newCostMinor: toWire(c.newCostMinor),
      })),
    });
    if (res.error) {
      const e = getApiError(res.error);
      dispatch(
        pushToast(
          'error',
          e.reason === 'STALE_PREVIEW' ? t('pricing.review.stale') : errorMessage(t, e),
        ),
      );
      return;
    }
    dispatch(pushToast('success', t('pricing.review.saved', { count: res.data.updated })));
    onDone();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['changes', changes.length],
          ['unchanged', unchanged],
          ['skipped', Object.values(skipped).reduce((a, n) => a + n, 0) + errors.length],
        ].map(([k, n]) => (
          <div key={k} className="rounded-md bg-canvas p-3">
            <p className="ltr-text font-mono text-xl font-extrabold text-ink">{n}</p>
            <p className="text-xs text-subtle">{t(`pricing.review.${k}`)}</p>
          </div>
        ))}
      </div>
      {Object.entries(skipped).map(([reason, n]) => (
        <p key={reason} className="text-xs text-subtle">
          {t(`pricing.review.skip.${reason}`, { count: n })}
        </p>
      ))}
      {errors.length > 0 && (
        <ul className="max-h-32 space-y-1 overflow-y-auto rounded-md bg-danger/5 p-3 text-xs text-danger">
          {errors.map((e) => (
            <li key={`${e.line}-${e.sku}`}>
              {t('pricing.review.line', { line: e.line })} {e.sku}:{' '}
              {t(`pricing.review.error.${e.message}`, { defaultValue: e.message })}
            </li>
          ))}
        </ul>
      )}
      {changes.length > 0 && (
        <div className="overflow-x-auto rounded-md border border-line/60">
          <table className="min-w-full text-xs">
            <thead className="bg-canvas text-subtle">
              <tr>
                <th className="px-3 py-2 text-start">{t('pricing.columns.product')}</th>
                <th className="px-3 py-2 text-end">{t('pricing.columns.cost')}</th>
                <th className="px-3 py-2 text-end">{t('pricing.columns.price')}</th>
              </tr>
            </thead>
            <tbody>
              {changes.slice(0, SHOWN).map((c) => (
                <tr
                  key={c.variantId}
                  className={`border-t border-line/60 ${c.belowCost ? 'bg-danger/5' : ''}`}
                >
                  <td className="px-3 py-2">
                    <p className="text-ink">{c.productName}</p>
                    <p className="ltr-text font-mono text-subtle">{c.sku}</p>
                  </td>
                  <td className="ltr-text whitespace-nowrap px-3 py-2 text-end font-mono">
                    {c.oldCostMinor === c.newCostMinor
                      ? money(c.newCostMinor)
                      : `${money(c.oldCostMinor)} → ${money(c.newCostMinor)}`}
                  </td>
                  <td className="ltr-text whitespace-nowrap px-3 py-2 text-end font-mono">
                    {c.oldPriceMinor === c.newPriceMinor
                      ? money(c.newPriceMinor)
                      : `${money(c.oldPriceMinor)} → ${money(c.newPriceMinor)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {changes.length > SHOWN && (
            <p className="border-t border-line/60 px-3 py-2 text-xs text-subtle">
              {t('pricing.review.more', { count: changes.length - SHOWN })}
            </p>
          )}
        </div>
      )}
      {belowCost > 0 && (
        <label className="flex items-start gap-2 rounded-md bg-warn/10 p-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            className="mt-0.5"
          />
          {t('pricing.review.belowCost', { count: belowCost })}
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={submit}
          loading={isLoading}
          disabled={!changes.length || (belowCost > 0 && !ack)}
        >
          {t('pricing.review.apply', { count: changes.length })}
        </Button>
        <Button variant="secondary" onClick={onBack}>
          {t('common.back')}
        </Button>
      </div>
    </div>
  );
}
