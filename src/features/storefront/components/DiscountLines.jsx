import { useTranslation } from 'react-i18next';
import { formatPrice } from '../../../utils/money';

export default function DiscountLines({ item, currency }) {
  const { t } = useTranslation();
  if (!item || !item.listPriceMinor || String(item.listPriceMinor) === String(item.priceMinor))
    return null;
  const money = (m) => formatPrice(m, currency.exponent, currency.code);
  const line = (label, value) => (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="ltr-text font-mono">{value}</dd>
    </div>
  );
  return (
    <dl className="space-y-1 text-xs text-subtle">
      {line(t('store.promo.listPrice'), money(item.listPriceMinor))}
      {BigInt(item.autoDiscountMinor || 0) > 0n &&
        line(item.autoPromotionName || t('store.promo.sale'), `-${money(item.autoDiscountMinor)}`)}
      {BigInt(item.codeDiscountMinor || 0) > 0n &&
        line(
          t('store.promo.codeLine', { code: item.promotionCode }),
          `-${money(item.codeDiscountMinor)}`,
        )}
    </dl>
  );
}
