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
import { usePartnerOptions } from '../../partners/hooks';
import { useCreateLocationMutation, useUpdateLocationMutation } from '../api';
import {
  SUGGESTED_TIMEZONES,
  emptyLocation,
  locationToValues,
  partnersForCountry,
  toLocationPayload,
  validateLocation,
} from '../locationForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function LocationDrawer({ mode, location, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isNew = mode === 'create';
  const disabled = !canWrite;
  const countries = useCountryOptions();
  const partners = usePartnerOptions();
  const [values, setValues] = useState(location ? locationToValues(location) : emptyLocation);
  const [errors, setErrors] = useState({});
  const [createLocation, createState] = useCreateLocationMutation();
  const [updateLocation, updateState] = useUpdateLocationMutation();

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const partnerOptions = partnersForCountry(partners.items, values.countryId).map((p) => ({
    value: p.id,
    label: p.name,
  }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateLocation(values, { isNew });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    const payload = toLocationPayload(values, { isNew });
    const result = isNew
      ? await createLocation(payload)
      : await updateLocation({ id: location.id, ...payload });
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      dispatch(pushToast('error', errorMessage(t, apiError)));
      return;
    }
    dispatch(
      pushToast('success', t(isNew ? 'locations.toasts.created' : 'locations.toasts.updated')),
    );
    if (isNew) onClose();
  };

  const country = countries.byId[values.countryId];
  const title = isNew
    ? t('locations.drawer.createTitle')
    : t('locations.drawer.editTitle', { code: location.code });

  return (
    <Drawer open title={title} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {disabled && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
        <FormField id="loc-code" label={t('locations.fields.code')} error={errors.code} required>
          <input
            id="loc-code"
            dir="ltr"
            disabled={disabled || !isNew}
            value={values.code}
            onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.toUpperCase() }))}
            aria-invalid={Boolean(errors.code)}
            className={inputClass}
          />
        </FormField>
        <FormField id="loc-name" label={t('locations.fields.name')} error={errors.name} required>
          <input
            id="loc-name"
            disabled={disabled}
            value={values.name}
            onChange={set('name')}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        {isNew ? (
          <SelectField
            id="loc-country"
            label={t('locations.fields.country')}
            value={values.countryId}
            onChange={(v) => setValues((s) => ({ ...s, countryId: v, partnerId: '' }))}
            options={countries.options}
            placeholder={t('common.select')}
            error={errors.countryId}
            required
          />
        ) : (
          <FormField id="loc-country-ro" label={t('locations.fields.country')}>
            <p className="text-sm text-ink">
              {country ? `${country.name} (${country.code})` : values.countryId}
            </p>
          </FormField>
        )}
        <SelectField
          id="loc-partner"
          label={t('locations.fields.partner')}
          value={values.partnerId}
          onChange={(v) => setValues((s) => ({ ...s, partnerId: v }))}
          options={partnerOptions}
          placeholder={t('locations.fields.noPartner')}
          error={errors.partnerId}
          disabled={disabled || !values.countryId}
        />
        <FormField id="loc-address" label={t('locations.fields.address')} error={errors.address}>
          <input
            id="loc-address"
            disabled={disabled}
            value={values.address}
            onChange={set('address')}
            className={inputClass}
          />
        </FormField>
        <FormField id="loc-city" label={t('locations.fields.city')} error={errors.city}>
          <input
            id="loc-city"
            disabled={disabled}
            value={values.city}
            onChange={set('city')}
            className={inputClass}
          />
        </FormField>
        <FormField
          id="loc-tz"
          label={t('locations.fields.timezone')}
          error={errors.timezone}
          hint={t('locations.fields.timezoneHint')}
          required
        >
          <input
            id="loc-tz"
            dir="ltr"
            list="tz-suggestions"
            disabled={disabled}
            value={values.timezone}
            onChange={set('timezone')}
            aria-invalid={Boolean(errors.timezone)}
            className={inputClass}
          />
          <datalist id="tz-suggestions">
            {SUGGESTED_TIMEZONES.map((tz) => (
              <option key={tz} value={tz} />
            ))}
          </datalist>
        </FormField>
        {!isNew && (
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              disabled={disabled}
              checked={values.isActive}
              onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))}
            />
            {t('locations.fields.isActive')}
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
