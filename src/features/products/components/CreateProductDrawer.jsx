import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useCategoryOptions } from '../../categories/hooks';
import { useCreateProductMutation } from '../api';
import { emptyProduct, toProductCreatePayload, validateProductCreate } from '../productForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function CreateProductDrawer({ onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const categories = useCategoryOptions();
  const [values, setValues] = useState(emptyProduct);
  const [errors, setErrors] = useState({});
  const [createProduct, { isLoading }] = useCreateProductMutation();
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateProductCreate(values);
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;
    const result = await createProduct(toProductCreatePayload(values));
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      return dispatch(pushToast('error', errorMessage(t, apiError)));
    }
    dispatch(pushToast('success', t('products.toasts.created')));
    onClose();
    return navigate(`/admin/products/${result.data.id}`);
  };

  return (
    <Drawer open title={t('products.create.title')} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField
          id="new-name"
          label={`${t('products.fields.name')} (English)`}
          error={errors.name || errors['translations.en.name']}
          required
        >
          <input
            id="new-name"
            value={values.name}
            onChange={set('name')}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        <FormField id="new-desc" label={t('products.fields.description')}>
          <textarea
            id="new-desc"
            rows={3}
            value={values.description}
            onChange={set('description')}
            className={inputClass}
          />
        </FormField>
        <SelectField
          id="new-category"
          label={t('products.fields.category')}
          value={values.categoryId}
          onChange={(v) => setValues((s) => ({ ...s, categoryId: v }))}
          options={categories.options}
          placeholder={t('products.fields.noCategory')}
        />
        <FormField id="new-brand" label={t('products.fields.brand')}>
          <input
            id="new-brand"
            value={values.brand}
            onChange={set('brand')}
            className={inputClass}
          />
        </FormField>
        <h3 className="pt-2 text-sm font-semibold text-ink">{t('products.create.firstVariant')}</h3>
        <FormField
          id="new-sku"
          label={t('products.fields.sku')}
          error={errors.sku || errors['variants.0.sku']}
          hint={t('products.fields.skuHint')}
          required
        >
          <input
            id="new-sku"
            dir="ltr"
            value={values.sku}
            onChange={(e) => setValues((v) => ({ ...v, sku: e.target.value.toUpperCase() }))}
            aria-invalid={Boolean(errors.sku)}
            className={inputClass}
          />
        </FormField>
        <FormField
          id="new-attrs"
          label={t('products.fields.attributes')}
          error={errors.attributes}
          hint={t('products.fields.attributesHint')}
        >
          <textarea
            id="new-attrs"
            rows={3}
            dir="ltr"
            value={values.attributesText}
            onChange={set('attributesText')}
            className={inputClass}
          />
        </FormField>
        <div className="flex gap-2">
          <Button type="submit" loading={isLoading}>
            {t('common.create')}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
