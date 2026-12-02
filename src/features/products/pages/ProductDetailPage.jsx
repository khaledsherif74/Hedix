import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { localized } from '../../../utils/localized';
import { useCategoryOptions } from '../../categories/hooks';
import { pushToast } from '../../ui/uiSlice';
import { useGetProductQuery, useUpdateProductMutation } from '../api';
import {
  PRODUCT_STATUSES,
  attributesLabel,
  buildProductUpdate,
  buildTranslationsUpdate,
  productToDetails,
  translationsToValues,
  validateTranslations,
} from '../productForm';
import ImagesPanel from '../components/ImagesPanel';
import TranslationsEditor from '../components/TranslationsEditor';
import VariantDrawer from '../components/VariantDrawer';
import { STATUS_TONE } from './ProductsPage';

function Section({ title, children, action }) {
  return (
    <section className="space-y-3 rounded-lg border border-line/60 bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function DetailsSection({ product, canWrite }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const categories = useCategoryOptions();
  const [values, setValues] = useState(productToDetails(product));
  const [updateProduct, { isLoading }] = useUpdateProductMutation();

  const save = async () => {
    const body = buildProductUpdate(product, values);
    if (Object.keys(body).length === 0)
      return dispatch(pushToast('success', t('common.noChanges')));
    const result = await updateProduct({ id: product.id, ...body });
    return result.error
      ? dispatch(pushToast('error', errorMessage(t, getApiError(result.error))))
      : dispatch(pushToast('success', t('products.toasts.updated')));
  };

  return (
    <Section title={t('products.detail.details')}>
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          id="d-status"
          label={t('products.fields.status')}
          value={values.status}
          disabled={!canWrite}
          onChange={(v) => setValues((s) => ({ ...s, status: v }))}
          options={PRODUCT_STATUSES.map((s) => ({ value: s, label: t(`products.statuses.${s}`) }))}
        />
        <SelectField
          id="d-category"
          label={t('products.fields.category')}
          value={values.categoryId}
          disabled={!canWrite}
          onChange={(v) => setValues((s) => ({ ...s, categoryId: v }))}
          options={categories.options}
          placeholder={t('products.fields.noCategory')}
        />
        <FormField id="d-brand" label={t('products.fields.brand')}>
          <input
            id="d-brand"
            disabled={!canWrite}
            value={values.brand}
            onChange={(e) => setValues((s) => ({ ...s, brand: e.target.value }))}
            className={inputClass}
          />
        </FormField>
      </div>
      {canWrite && (
        <Button loading={isLoading} onClick={save}>
          {t('common.save')}
        </Button>
      )}
    </Section>
  );
}

function TranslationsSection({ product, canWrite }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [values, setValues] = useState(translationsToValues(product.translations));
  const [errors, setErrors] = useState({});
  const [updateProduct, { isLoading }] = useUpdateProductMutation();

  const save = async () => {
    const clientErrors = Object.fromEntries(
      Object.entries(validateTranslations(values)).map(([k, v]) => [k, t(v)]),
    );
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return undefined;
    const translations = buildTranslationsUpdate(product.translations, values);
    if (!translations) return dispatch(pushToast('success', t('common.noChanges')));
    const result = await updateProduct({ id: product.id, translations });
    return result.error
      ? dispatch(pushToast('error', errorMessage(t, getApiError(result.error))))
      : dispatch(pushToast('success', t('products.toasts.updated')));
  };

  return (
    <Section title={t('products.detail.translations')}>
      <TranslationsEditor
        value={values}
        onChange={setValues}
        errors={errors}
        disabled={!canWrite}
      />
      {canWrite && (
        <Button loading={isLoading} onClick={save}>
          {t('common.save')}
        </Button>
      )}
    </Section>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const canWrite = useCan('products:write');
  const { data: product, error, isLoading, refetch } = useGetProductQuery(id);
  const [variantDrawer, setVariantDrawer] = useState(null);

  if (isLoading) return <Splash />;
  if (error) return <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />;

  const name = localized(product.translations, i18n.language);
  return (
    <div className="space-y-5">
      <Link
        to="/admin/products"
        className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
      >
        <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
        {t('products.detail.back')}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">{name}</h1>
        <span className="ltr-text font-mono text-sm text-subtle">{product.code}</span>
        <StatusBadge tone={STATUS_TONE[product.status]}>
          {t(`products.statuses.${product.status}`)}
        </StatusBadge>
      </div>

      <DetailsSection key={`d-${product.updatedAt}`} product={product} canWrite={canWrite} />
      <TranslationsSection key={`t-${product.updatedAt}`} product={product} canWrite={canWrite} />

      <Section
        title={t('products.detail.variants')}
        action={
          canWrite && (
            <Button variant="secondary" onClick={() => setVariantDrawer({})}>
              <Plus size={16} aria-hidden="true" />
              {t('products.variants.add')}
            </Button>
          )
        }
      >
        <ul className="divide-y divide-line">
          {product.variants.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => setVariantDrawer({ variant: v })}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-start hover:bg-canvas focus:bg-canvas focus:outline-none"
              >
                <span>
                  <span className="ltr-text font-mono text-sm text-ink">{v.sku}</span>
                  <span className="ms-3 text-sm text-subtle">{attributesLabel(v.attributes)}</span>
                </span>
                <StatusBadge tone={v.isActive ? 'success' : 'neutral'}>
                  {v.isActive ? t('common.active') : t('common.inactive')}
                </StatusBadge>
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t('products.detail.images')}>
        <ImagesPanel product={product} productName={name} canWrite={canWrite} />
      </Section>

      {variantDrawer && (
        <VariantDrawer
          key={variantDrawer.variant ? variantDrawer.variant.id : 'new'}
          productId={product.id}
          variant={variantDrawer.variant}
          canWrite={canWrite}
          onClose={() => setVariantDrawer(null)}
        />
      )}
    </div>
  );
}
