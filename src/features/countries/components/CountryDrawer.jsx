import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import {
  useCreateCountryMutation,
  useSetCountryCurrenciesMutation,
  useUpdateCountryMutation,
} from '../api';
import {
  currenciesFromCountry,
  toCurrencyPayload,
  validateCountry,
  validateCurrencies,
} from '../countryForm';
import CurrenciesEditor from './CurrenciesEditor';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function CountryDrawer({ mode, country, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isNew = mode === 'create';
  const disabled = !canWrite;

  const [values, setValues] = useState({
    code: country ? country.code : '',
    name: country ? country.name : '',
    isActive: country ? country.isActive : true,
  });
  const [currencies, setCurrencies] = useState(country ? currenciesFromCountry(country) : []);
  const [errors, setErrors] = useState({});

  const [createCountry, createState] = useCreateCountryMutation();
  const [updateCountry, updateState] = useUpdateCountryMutation();
  const [setCountryCurrencies, currenciesState] = useSetCountryCurrenciesMutation();

  const toast = (type, message) => dispatch(pushToast(type, message));
  const fail = (error) => {
    const apiError = getApiError(error);
    setErrors(apiError.fieldErrors);
    toast('error', errorMessage(t, apiError));
  };

  const onDetailsSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = {
      ...validateCountry(values, { isNew }),
      ...(isNew ? validateCurrencies(currencies) : {}),
    };
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    if (isNew) {
      const result = await createCountry({
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        isActive: values.isActive,
        currencies: toCurrencyPayload(currencies),
      });
      if (result.error) return fail(result.error);
      toast('success', t('countries.toasts.created'));
      return onClose();
    }
    const result = await updateCountry({
      id: country.id,
      name: values.name.trim(),
      isActive: values.isActive,
    });
    if (result.error) return fail(result.error);
    toast('success', t('countries.toasts.updated'));
    return undefined;
  };

  const onCurrenciesSave = async () => {
    const clientErrors = validateCurrencies(currencies, { requireOne: true });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;
    const result = await setCountryCurrencies({
      id: country.id,
      currencies: toCurrencyPayload(currencies),
    });
    if (result.error) return fail(result.error);
    return toast('success', t('countries.toasts.currenciesSaved'));
  };

  const title = isNew
    ? t('countries.drawer.createTitle')
    : t('countries.drawer.editTitle', { code: country.code });

  return (
    <Drawer open title={title} onClose={onClose}>
      <div className="space-y-8">
        {disabled && (
          <p className="rounded-md border border-line bg-canvas px-3 py-2 text-sm text-subtle">
            {t('countries.drawer.globalOnly')}
          </p>
        )}

        <form onSubmit={onDetailsSubmit} noValidate className="space-y-4">
          <h3 className="text-sm font-semibold text-ink">{t('countries.drawer.details')}</h3>
          <FormField
            id="country-code"
            label={t('countries.fields.code')}
            error={errors.code}
            required
          >
            <input
              id="country-code"
              dir="ltr"
              maxLength={2}
              disabled={disabled || !isNew}
              value={values.code}
              onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.toUpperCase() }))}
              aria-invalid={Boolean(errors.code)}
              className={inputClass}
            />
          </FormField>
          <FormField
            id="country-name"
            label={t('countries.fields.name')}
            error={errors.name}
            required
          >
            <input
              id="country-name"
              disabled={disabled}
              value={values.name}
              onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
              aria-invalid={Boolean(errors.name)}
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
            {t('countries.fields.isActive')}
          </label>

          {isNew && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold text-ink">{t('countries.drawer.currencies')}</h3>
              <CurrenciesEditor
                value={currencies}
                onChange={setCurrencies}
                errors={errors}
                disabled={disabled}
              />
            </div>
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

        {!isNew && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-ink">{t('countries.drawer.currencies')}</h3>
            <CurrenciesEditor
              value={currencies}
              onChange={setCurrencies}
              errors={errors}
              disabled={disabled}
            />
            {canWrite && (
              <Button loading={currenciesState.isLoading} onClick={onCurrenciesSave}>
                {t('countries.drawer.saveCurrencies')}
              </Button>
            )}
          </section>
        )}
      </div>
    </Drawer>
  );
}
