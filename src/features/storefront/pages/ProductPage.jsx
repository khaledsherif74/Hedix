import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { errorMessage, getApiError } from '../../../utils/apiError';
import Availability from '../components/Availability';
import Price from '../components/Price';
import ProductImage from '../components/ProductImage';
import { useGetStoreProductQuery } from '../storeApi';
import { useStore } from '../storeContext';

const attributeText = (attributes) =>
  attributes && typeof attributes === 'object' ? Object.values(attributes).join(' · ') : '';

export default function ProductPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { country, countryInfo } = useStore();
  const [imageIndex, setImageIndex] = useState(0);
  const query = useGetStoreProductQuery({ id, country, locale: i18n.language });

  if (query.isLoading) return <Splash />;
  if (query.isError) {
    const err = getApiError(query.error);
    if (err && err.status === 404) {
      return (
        <div className="space-y-4">
          <EmptyState
            title={t('store.product.notInCountry', {
              country: countryInfo.name,
            })}
          />
          <Link to="/" className="inline-block text-sm font-semibold text-brand">
            {t('store.product.back')}
          </Link>
        </div>
      );
    }
    return (
      <ErrorState message={errorMessage(t, err) || t('store.loadError')} onRetry={query.refetch} />
    );
  }

  const { product, machines, country: info } = query.data;
  const image = product.images[imageIndex] || product.images[0];
  return (
    <div className="space-y-6">
      <Link to="/" className="inline-block text-sm font-semibold text-brand">
        {t('store.product.back')}
      </Link>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <ProductImage url={image ? image.url : null} alt={product.name} className="w-full" />
          {product.images.length > 1 && (
            <ul className="flex flex-wrap gap-2">
              {product.images.map((img, i) => (
                <li key={img.url}>
                  <button
                    type="button"
                    aria-label={`${product.name} ${i + 1}`}
                    aria-pressed={i === imageIndex}
                    onClick={() => setImageIndex(i)}
                    className={`block h-16 w-16 overflow-hidden rounded-md bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                      i === imageIndex ? 'ring-2 ring-brand' : ''
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-ink">{product.name}</h1>
            {product.brand && <p className="text-sm text-subtle">{product.brand}</p>}
            <p className="ltr-text font-mono text-xs text-subtle">{product.code}</p>
          </div>
          {product.description && <p className="text-sm text-ink">{product.description}</p>}

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink">{t('store.product.options')}</h2>
            <ul className="space-y-2">
              {product.variants.map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface p-3 shadow-card"
                >
                  <span className="text-sm text-ink">
                    {attributeText(v.attributes) || product.name}
                  </span>
                  <span className="flex items-center gap-3">
                    <Price
                      minor={v.priceMinor}
                      listMinor={v.listPriceMinor}
                      currency={info.currency}
                    />
                    <Availability count={v.available} />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink">{t('store.product.where')}</h2>
            {machines.length === 0 ? (
              <p className="text-sm text-subtle">{t('store.product.whereEmpty')}</p>
            ) : (
              <ul className="space-y-2">
                {machines.map((m) => (
                  <li key={m.code}>
                    <Link
                      to={`/m/${encodeURIComponent(m.code)}`}
                      className="flex items-center justify-between gap-3 rounded-lg bg-surface p-3 shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-ink">
                          {m.locationName}
                        </span>
                        <span className="text-xs text-subtle">{m.city}</span>
                      </span>
                      <span className="ltr-text font-mono text-xs text-subtle">{m.code}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
