import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useAddVariantMutation, useUpdateVariantMutation } from '../api';
import {
  buildVariantUpdate,
  emptyVariant,
  toVariantCreatePayload,
  validateVariant,
  variantToValues,
} from '../productForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function VariantDrawer({ productId, variant, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isNew = !variant;
  const disabled = !canWrite;
  const [values, setValues] = useState(variant ? variantToValues(variant) : emptyVariant);
  const [errors, setErrors] = useState({});
  const [addVariant, addState] = useAddVariantMutation();
  const [updateVariant, updateState] = useUpdateVariantMutation();

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateVariant(values, { isNew });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    let result;
    if (isNew) {
      result = await addVariant({ id: productId, ...toVariantCreatePayload(values) });
    } else {
      const body = buildVariantUpdate(variant, values);
      if (Object.keys(body).length === 0)
        return dispatch(pushToast('success', t('common.noChanges')));
      result = await updateVariant({ id: productId, variantId: variant.id, ...body });
    }
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      return dispatch(pushToast('error', errorMessage(t, apiError)));
    }
    dispatch(
      pushToast(
        'success',
        t(isNew ? 'products.toasts.variantAdded' : 'products.toasts.variantUpdated'),
      ),
    );
    return onClose();
  };

  return (
    <Drawer open title={isNew ? t('products.variants.addTitle') : variant.sku} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField
          id="var-sku"
          label={t('products.fields.sku')}
          error={errors.sku}
          hint={isNew ? t('products.fields.skuHint') : t('products.variants.skuLocked')}
          required
        >
          <input
            id="var-sku"
            dir="ltr"
            disabled={disabled || !isNew}
            value={values.sku}
            onChange={(e) => setValues((v) => ({ ...v, sku: e.target.value.toUpperCase() }))}
            aria-invalid={Boolean(errors.sku)}
            className={inputClass}
          />
        </FormField>
        <FormField
          id="var-attrs"
          label={t('products.fields.attributes')}
          error={errors.attributes}
          hint={t('products.fields.attributesHint')}
        >
          <textarea
            id="var-attrs"
            rows={3}
            dir="ltr"
            disabled={disabled}
            value={values.attributesText}
            onChange={(e) => setValues((v) => ({ ...v, attributesText: e.target.value }))}
            className={inputClass}
          />
        </FormField>
        <FormField id="var-order" label={t('products.fields.sortOrder')} error={errors.sortOrder}>
          <input
            id="var-order"
            type="number"
            min={0}
            dir="ltr"
            disabled={disabled}
            value={values.sortOrder}
            onChange={(e) => setValues((v) => ({ ...v, sortOrder: e.target.value }))}
            className={inputClass}
          />
        </FormField>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            disabled={disabled}
            checked={values.isActive}
            onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))}
          />
          {t('products.fields.variantActive')}
        </label>
        {canWrite && (
          <div className="flex gap-2">
            <Button type="submit" loading={addState.isLoading || updateState.isLoading}>
              {isNew ? t('common.create') : t('common.save')}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
          </div>
        )}
      </form>
    </Drawer>
  );
}
