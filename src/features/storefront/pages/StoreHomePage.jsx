import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Logo from '../../../components/Logo';
import { searchInputClass } from '../../../components/FormField';
import Pagination from '../../../components/Pagination';
import Splash from '../../../components/Splash';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { errorMessage, getApiError } from '../../../utils/apiError';
import CategoryPills from '../components/CategoryPills';
import ProductCard from '../components/ProductCard';
import { useGetCatalogQuery, useListStoreCategoriesQuery } from '../storeApi';
import { useStore } from '../storeContext';

const PAGE_SIZE = 24;

export default function StoreHomePage() {
  const { t, i18n } = useTranslation();
  const { country, countryInfo } = useStore();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim(), 300);
  const locale = i18n.language;

  useEffect(() => setPage(1), [country, q, categoryId]);

  const categories = useListStoreCategoriesQuery({ locale });
  const catalog = useGetCatalogQuery({
    country,
    locale,
    q: q || undefined,
    categoryId: categoryId || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const items = catalog.data ? catalog.data.items : [];
  return (
    <div className="space-y-6">
      <section className="flex items-center gap-4 pt-2">
        <span className="hidden shrink-0 sm:block">
          <Logo size={56} />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
            {t('store.home.title')}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-subtle">
            {t('store.home.subtitle', { country: countryInfo.name })}
          </p>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 flex-1">
          <CategoryPills
            categories={categories.data ? categories.data.items : []}
            value={categoryId}
            onChange={setCategoryId}
          />
        </div>
        <div className="relative w-full md:mb-2 md:w-72">
          <Search
            size={16}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={t('common.search')}
            placeholder={t('store.home.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${searchInputClass} rounded-full bg-surface-2 ps-10`}
          />
        </div>
      </div>

      {catalog.data && items.length > 0 && (
        <p className="text-sm text-subtle">
          {t('store.home.count', { count: catalog.data.total })}
        </p>
      )}

      {catalog.isError ? (
        <ErrorState
          message={errorMessage(t, getApiError(catalog.error)) || t('store.loadError')}
          onRetry={catalog.refetch}
        />
      ) : catalog.isLoading ? (
        <Splash />
      ) : items.length === 0 ? (
        <EmptyState title={t('store.home.empty')} hint={t('store.home.emptyHint')} />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
            {items.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} currency={catalog.data.country.currency} />
              </li>
            ))}
          </ul>
          <Pagination
            page={catalog.data.page}
            pageSize={catalog.data.pageSize}
            total={catalog.data.total}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
