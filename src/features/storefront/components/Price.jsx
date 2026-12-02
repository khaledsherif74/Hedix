import { formatPrice } from '../../../utils/money';

export default function Price({ minor, currency, listMinor = null, className = '' }) {
  const text = (m) => formatPrice(m, currency.exponent, currency.code);
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      {listMinor !== null && listMinor !== undefined && (
        <s className="ltr-text font-mono text-xs font-normal text-subtle">{text(listMinor)}</s>
      )}
      <span className="ltr-text font-mono font-semibold text-brand">{text(minor)}</span>
    </span>
  );
}
