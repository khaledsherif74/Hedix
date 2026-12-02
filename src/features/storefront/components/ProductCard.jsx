import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Availability from './Availability';
import Price from './Price';
import ProductImage from './ProductImage';

export default function ProductCard({ product, currency }) {
  const { t } = useTranslation();
  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex h-full flex-col rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
    >
      <ProductImage
        url={product.imageUrl}
        alt=""
        className="rounded-lg border border-line transition group-hover:border-subtle"
      />
      <div className="flex flex-1 flex-col gap-1 px-1 pt-3">
        {product.brand && <span className="text-xs text-subtle">{product.brand}</span>}
        <span className="text-sm uppercase leading-snug text-ink group-hover:text-brand">
          {product.name}
        </span>
        <span className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1 text-sm text-subtle">
          {t('store.product.from')}
          <Price minor={product.fromMinor} currency={currency} />
        </span>
        <Availability count={product.available} />
      </div>
    </Link>
  );
}
