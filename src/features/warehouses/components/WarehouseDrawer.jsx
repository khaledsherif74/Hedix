import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useCountryOptions } from '../../countries/hooks';
import { useCreateWarehouseMutation, useUpdateWarehouseMutation } from '../api';
import {
  emptyWarehouse,
  toWarehousePayload,
  validateWarehouse,
  warehouseToValues,
} from '../warehouseForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function WarehouseDrawer({ mode, warehouse, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isNew = mode === 'create';
  const disabled = !canWrite;
  const countries = useCountryOptions();
  const [values, setValues] = useState(warehouse ? warehouseToValues(warehouse) : emptyWarehouse);
  const [errors, setErrors] = useState({});
  const [createWarehouse, createState] = useCreateWarehouseMutation();
  const [updateWarehouse, updateState] = useUpdateWarehouseMutation();

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateWarehouse(values, { isNew });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;
    const payload = toWarehousePayload(values, { isNew });
    const result = isNew
      ? await createWarehouse(payload)
      : await updateWarehouse({ id: warehouse.id, ...payload });
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      dispatch(
        pushToast(
          'error',
          apiError.code === 'CONFLICT' && apiError.message
            ? apiError.message
            : errorMessage(t, apiError),
        ),
      );
      return;
    }
    dispatch(
      pushToast('success', t(isNew ? 'warehouses.toasts.created' : 'warehouses.toasts.updated')),
    );
    if (isNew) onClose();
  };

  const country = countries.byId[values.countryId];
  return (
    <Drawer
      open
      title={
        isNew
          ? t('warehouses.drawer.createTitle')
          : t('warehouses.drawer.editTitle', { code: warehouse.code })
      }
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {disabled && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
        <FormField id="wh-code" label={t('warehouses.fields.code')} error={errors.code} required>
          <input
            id="wh-code"
            dir="ltr"
            disabled={disabled || !isNew}
            value={values.code}
            onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.toUpperCase() }))}
            aria-invalid={Boolean(errors.code)}
            className={inputClass}
          />
        </FormField>
        <FormField id="wh-name" label={t('warehouses.fields.name')} error={errors.name} required>
          <input
            id="wh-name"
            disabled={disabled}
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        {isNew ? (
          <SelectField
            id="wh-country"
            label={t('warehouses.fields.country')}
            value={values.countryId}
            onChange={(v) => setValues((s) => ({ ...s, countryId: v }))}
            options={countries.options}
            placeholder={t('common.select')}
            error={errors.countryId}
            required
          />
        ) : (
          <FormField id="wh-country-ro" label={t('warehouses.fields.country')}>
            <p className="text-sm text-ink">
              {country ? `${country.name} (${country.code})` : values.countryId}
            </p>
          </FormField>
        )}
        <FormField id="wh-address" label={t('warehouses.fields.address')} error={errors.address}>
          <input
            id="wh-address"
            disabled={disabled}
            value={values.address}
            onChange={(e) => setValues((v) => ({ ...v, address: e.target.value }))}
            className={inputClass}
          />
        </FormField>
        {!isNew && (
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              disabled={disabled}
              checked={values.isActive}
              onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))}
            />
            {t('warehouses.fields.isActive')}
          </label>
        )}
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
