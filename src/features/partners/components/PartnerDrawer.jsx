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
import { useCreatePartnerMutation, useUpdatePartnerMutation } from '../api';
import { emptyPartner, partnerToValues, toPartnerPayload, validatePartner } from '../partnerForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function PartnerDrawer({ mode, partner, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isNew = mode === 'create';
  const disabled = !canWrite;
  const countries = useCountryOptions();
  const [values, setValues] = useState(partner ? partnerToValues(partner) : emptyPartner);
  const [errors, setErrors] = useState({});
  const [createPartner, createState] = useCreatePartnerMutation();
  const [updatePartner, updateState] = useUpdatePartnerMutation();

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validatePartner(values, { isNew });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    const payload = toPartnerPayload(values, { isNew });
    const result = isNew
      ? await createPartner(payload)
      : await updatePartner({ id: partner.id, ...payload });
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      dispatch(pushToast('error', errorMessage(t, apiError)));
      return;
    }
    dispatch(
      pushToast('success', t(isNew ? 'partners.toasts.created' : 'partners.toasts.updated')),
    );
    if (isNew) onClose();
  };

  const title = isNew
    ? t('partners.drawer.createTitle')
    : t('partners.drawer.editTitle', { code: partner.code });
  const country = countries.byId[values.countryId];

  return (
    <Drawer open title={title} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {disabled && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
        <FormField id="partner-code" label={t('partners.fields.code')} error={errors.code} required>
          <input
            id="partner-code"
            dir="ltr"
            disabled={disabled || !isNew}
            value={values.code}
            onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.toUpperCase() }))}
            aria-invalid={Boolean(errors.code)}
            className={inputClass}
          />
        </FormField>
        <FormField id="partner-name" label={t('partners.fields.name')} error={errors.name} required>
          <input
            id="partner-name"
            disabled={disabled}
            value={values.name}
            onChange={set('name')}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        {isNew ? (
          <SelectField
            id="partner-country"
            label={t('partners.fields.country')}
            value={values.countryId}
            onChange={(v) => setValues((s) => ({ ...s, countryId: v }))}
            options={countries.options}
            placeholder={t('common.select')}
            error={errors.countryId}
            required
          />
        ) : (
          <FormField id="partner-country-ro" label={t('partners.fields.country')}>
            <p className="text-sm text-ink">
              {country ? `${country.name} (${country.code})` : values.countryId}
            </p>
          </FormField>
        )}
        <FormField
          id="partner-contact-name"
          label={t('partners.fields.contactName')}
          error={errors.contactName}
        >
          <input
            id="partner-contact-name"
            disabled={disabled}
            value={values.contactName}
            onChange={set('contactName')}
            className={inputClass}
          />
        </FormField>
        <FormField
          id="partner-contact-email"
          label={t('partners.fields.contactEmail')}
          error={errors.contactEmail}
        >
          <input
            id="partner-contact-email"
            type="email"
            dir="ltr"
            disabled={disabled}
            value={values.contactEmail}
            onChange={set('contactEmail')}
            aria-invalid={Boolean(errors.contactEmail)}
            className={inputClass}
          />
        </FormField>
        <FormField
          id="partner-contact-phone"
          label={t('partners.fields.contactPhone')}
          error={errors.contactPhone}
        >
          <input
            id="partner-contact-phone"
            dir="ltr"
            disabled={disabled}
            value={values.contactPhone}
            onChange={set('contactPhone')}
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
            {t('partners.fields.isActive')}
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
