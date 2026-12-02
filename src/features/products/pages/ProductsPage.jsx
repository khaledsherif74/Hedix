import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ImageOff, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import Tabs from '../../../components/Tabs';
import { useCan } from '../../../hooks/usePermission';
import PricingTab from '../../pricing/components/PricingTab';
import ChangesTab from '../../pricing/components/ChangesTab';
import { pillSelectClass } from '../../../components/FormField';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { localized } from '../../../utils/localized';
import { useCategoryOptions } from '../../categories/hooks';
import { useListProductsQuery } from '../api';
import { PRODUCT_STATUSES } from '../productForm';
import CreateProductDrawer from '../components/CreateProductDrawer';

export const STATUS_TONE = { ACTIVE: 'success', DRAFT: 'warning', ARCHIVED: 'neutral' };

function ProductList() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const categories = useCategoryOptions();
  const [searchInput, setSearchInput] = useState('');
  const q = useDebouncedValue(searchInput.trim());
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(categoryId ? { categoryId } : {}),
    }),
    [page, q, status, categoryId],
  );
  const { data, error, isLoading, isFetching, refetch } = useListProductsQuery(params);

  const columns = [
    {
      key: 'image',
      header: '',
      className: 'w-14',
      render: (p) =>
        p.images[0] ? (
          <img
            src={p.images[0].url}
            alt=""
            loading="lazy"
            className="h-10 w-10 rounded object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded bg-canvas text-subtle">
            <ImageOff size={16} aria-hidden="true" />
          </span>
        ),
    },
    {
      key: 'name',
      header: t('products.columns.product'),
      render: (p) => (
        <div>
          <p className="font-medium">{localized(p.translations, i18n.language)}</p>
          <p className="ltr-text font-mono text-xs text-subtle">{p.code}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: t('products.columns.category'),
      render: (p) =>
        p.categoryId && categories.byId[p.categoryId]
          ? localized(categories.byId[p.categoryId].translations, i18n.language)
          : '',
    },
    { key: 'variants', header: t('products.columns.variants'), render: (p) => p.variants.length },
    {
      key: 'status',
      header: t('products.columns.status'),
      render: (p) => (
        <StatusBadge tone={STATUS_TONE[p.status]}>{t(`products.statuses.${p.status}`)}</StatusBadge>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Can permission="products:write">
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden="true" />
            {t('products.new')}
          </Button>
        </Can>
      </div>
      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('products.searchPlaceholder')}
      >
        <select
          aria-label={t('products.fields.status')}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('common.all')}</option>
          {PRODUCT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`products.statuses.${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('products.fields.category')}
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('products.allCategories')}</option>
          {categories.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(p) => navigate(`/admin/products/${p.id}`)}
        emptyTitle={t('products.empty.title')}
        emptyHint={t('products.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      {creating && <CreateProductDrawer onClose={() => setCreating(false)} />}
    </div>
  );
}

// Phase 10c: Products & pricing in one page (replaces Price Books).
export default function ProductsPage() {
  const { t } = useTranslation();
  const canPrices = useCan('pricebooks:read');
  const [params, setParams] = useSearchParams();
  const tabs = [
    { key: 'products', label: t('pricing.tabs.products') },
    ...(canPrices
      ? [
          { key: 'pricing', label: t('pricing.tabs.pricing') },
          { key: 'changes', label: t('pricing.tabs.changes') },
        ]
      : []),
  ];
  const tab = tabs.some((x) => x.key === params.get('tab')) ? params.get('tab') : 'products';
  return (
    <div className="space-y-4">
      <PageHeader title={t('pricing.title')} subtitle={t('pricing.subtitle')} />
      {tabs.length > 1 && (
        <Tabs
          label={t('pricing.title')}
          tabs={tabs}
          value={tab}
          onChange={(k) => setParams(k === 'products' ? {} : { tab: k }, { replace: true })}
        />
      )}
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'products' && <ProductList />}
        {tab === 'pricing' && <PricingTab />}
        {tab === 'changes' && <ChangesTab />}
      </div>
    </div>
  );
}
