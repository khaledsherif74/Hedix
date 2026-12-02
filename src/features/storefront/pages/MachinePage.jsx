import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { errorMessage, getApiError } from '../../../utils/apiError';
import Availability from '../components/Availability';
import Price from '../components/Price';
import ProductImage from '../components/ProductImage';
import { useGetMachinePageQuery } from '../storeApi';
import { useStore } from '../storeContext';

const attributeText = (attributes) =>
  attributes && typeof attributes === 'object' ? Object.values(attributes).join(' · ') : '';

export default function MachinePage() {
  const { code } = useParams();
  const { t, i18n } = useTranslation();
  const { setCountry } = useStore();
  const query = useGetMachinePageQuery({ code, locale: i18n.language }, { pollingInterval: 30000 });
  const data = query.data;

  const machineCountry = data ? data.country.code : null;
  useEffect(() => {
    if (machineCountry) setCountry(machineCountry);
  }, [machineCountry, setCountry]);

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

  const { machine, items, country } = data;
  return (
    <div className="space-y-5">
      <section className="flex items-stretch gap-4 rounded-lg bg-locker p-5 text-white">
        <div className="min-w-0 flex-1 space-y-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              machine.online ? 'bg-ok/25 text-white' : 'bg-warn/30 text-white'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-2 w-2 rounded-full ${machine.online ? 'bg-ok' : 'bg-warn'}`}
            />
            {machine.online ? t('store.machine.online') : t('store.machine.offline')}
          </span>
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">
            {machine.locationName}
          </h1>
          <p className="text-sm text-white/70">
            {[machine.city, machine.partnerName].filter(Boolean).join(', ')}
          </p>
        </div>
        <span className="ltr-text self-start rounded-sm border border-brass/60 px-2 py-1 font-mono text-xs font-semibold text-brass">
          {machine.code}
        </span>
      </section>

      {!machine.purchasable && (
        <p role="status" className="rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
          {machine.online ? t('store.machine.pausedNotice') : t('store.machine.offlineNotice')}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState title={t('store.machine.empty')} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <li
              key={item.variantId}
              className={`flex h-full flex-col gap-2 rounded-md border border-line bg-surface p-3 ${
                machine.purchasable ? '' : 'opacity-70'
              }`}
            >
              <ProductImage url={item.imageUrl} alt="" />
              <span className="text-sm font-semibold leading-snug text-ink">{item.name}</span>
              {attributeText(item.attributes) && (
                <span className="text-xs text-subtle">{attributeText(item.attributes)}</span>
              )}
              <Price
                minor={item.priceMinor}
                listMinor={item.listPriceMinor}
                currency={country.currency}
                className="text-sm"
              />
              <Availability count={item.available} />
              {machine.purchasable && item.available > 0 && (
                <Link
                  to={`/m/${encodeURIComponent(machine.code)}/buy/${item.variantId}`}
                  aria-label={t('store.machine.buyItem', { name: item.name })}
                  className="mt-auto flex min-h-11 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-brand-ink hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                >
                  {t('store.machine.buy')}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      <Link
        to="/"
        className="flex min-h-12 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-5 text-sm font-semibold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
      >
        {t('store.machine.explore')}
        <ChevronRight size={16} className="rtl:rotate-180" aria-hidden="true" />
      </Link>
    </div>
  );
}
