import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { LANGUAGES } from '../../../i18n';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useCreateCategoryMutation, useUpdateCategoryMutation } from '../api';
import { useCategoryOptions } from '../hooks';
import {
  buildCategoryUpdate,
  categoryToValues,
  emptyCategory,
  toCategoryCreatePayload,
  validateCategory,
} from '../categoryForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function CategoryDrawer({ mode, category, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isNew = mode === 'create';
  const disabled = !canWrite;
  const parents = useCategoryOptions(category ? category.id : undefined);
  const [values, setValues] = useState(category ? categoryToValues(category) : emptyCategory);
  const [errors, setErrors] = useState({});
  const [createCategory, createState] = useCreateCategoryMutation();
  const [updateCategory, updateState] = useUpdateCategoryMutation();

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateCategory(values);
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    let result;
    if (isNew) {
      result = await createCategory(toCategoryCreatePayload(values));
    } else {
      const body = buildCategoryUpdate(category, values);
      if (Object.keys(body).length === 0)
        return dispatch(pushToast('success', t('common.noChanges')));
      result = await updateCategory({ id: category.id, ...body });
    }
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      return dispatch(pushToast('error', errorMessage(t, apiError)));
    }
    dispatch(
      pushToast('success', t(isNew ? 'categories.toasts.created' : 'categories.toasts.updated')),
    );
    return isNew ? onClose() : undefined;
  };

  return (
    <Drawer
      open
      title={isNew ? t('categories.drawer.createTitle') : t('categories.drawer.editTitle')}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {disabled && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
        <h3 className="text-sm font-semibold text-ink">{t('categories.drawer.names')}</h3>
        {LANGUAGES.map((l) => (
          <FormField
            key={l.code}
            id={`cat-name-${l.code}`}
            label={`${l.label}${l.code === 'en' ? '' : ` (${t('common.optional')})`}`}
            error={errors[l.code] || errors[`translations.${l.code}.name`]}
            required={l.code === 'en'}
          >
            <input
              id={`cat-name-${l.code}`}
              dir={l.dir}
              lang={l.code}
              disabled={disabled}
              value={values.names[l.code]}
              onChange={(e) =>
                setValues((v) => ({ ...v, names: { ...v.names, [l.code]: e.target.value } }))
              }
              aria-invalid={Boolean(errors[l.code])}
              className={inputClass}
            />
          </FormField>
        ))}
        <SelectField
          id="cat-parent"
          label={t('categories.fields.parent')}
          value={values.parentId}
          disabled={disabled}
          onChange={(v) => setValues((s) => ({ ...s, parentId: v }))}
          options={parents.options}
          placeholder={t('categories.fields.noParent')}
          error={errors.parentId}
        />
        <FormField id="cat-order" label={t('categories.fields.sortOrder')} error={errors.sortOrder}>
          <input
            id="cat-order"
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
          {t('categories.fields.isActive')}
        </label>
        {canWrite && (
          <div className="flex gap-2">
            <Button type="submit" loading={createState.isLoading || updateState.isLoading}>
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
