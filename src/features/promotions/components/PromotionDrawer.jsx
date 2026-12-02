import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useCountryOptions } from '../../countries/hooks';
import { useListMachinesQuery } from '../../machines/api';
import { useListProductsQuery } from '../../products/api';
import { pushToast } from '../../ui/uiSlice';
import { useCreatePromotionMutation, useUpdatePromotionMutation } from '../api';
import {
  emptyPromotion,
  promotionToValues,
  toPromotionPayload,
  validatePromotion,
} from '../promotionForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

function TargetPicker({ id, label, hint, options, value, onChange }) {
  const [filter, setFilter] = useState('');
  const shown = options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()));
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <FormField id={id} label={label} hint={hint}>
      <div className="space-y-2">
        <input
          id={id}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={inputClass}
        />
        <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-line p-2">
          {shown.map((o) => (
            <label key={o.value} className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={value.includes(o.value)}
                onChange={() => toggle(o.value)}
              />
              <span className="ltr-text">{o.label}</span>
            </label>
          ))}
        </div>
      </div>
    </FormField>
  );
}

export default function PromotionDrawer({ promotion, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const countries = useCountryOptions();
  const editing = Boolean(promotion);
  const country = (id) => countries.byId[id];
  const exponentOf = (id) => {
    const c = country(id);
    const cur = c && (c.currencies.find((x) => x.isDefault) || c.currencies[0]);
    return cur ? cur.minorUnitExponent : 2;
  };
  const [values, setValues] = useState(() =>
    promotion ? promotionToValues(promotion, exponentOf(promotion.countryId)) : emptyPromotion,
  );
  const [errors, setErrors] = useState({});
  const [create, { isLoading: creating }] = useCreatePromotionMutation();
  const [update, { isLoading: saving }] = useUpdatePromotionMutation();
  const set = (k) => (v) => setValues((s) => ({ ...s, [k]: v }));
  const used = editing && promotion.usedCount > 0;

  const products = useListProductsQuery({ page: 1, pageSize: 100, status: 'ACTIVE' });
  const machines = useListMachinesQuery(
    { page: 1, pageSize: 100, countryId: values.countryId },
    { skip: !values.countryId },
  );
  const productOptions = useMemo(
    () =>
      ((products.data && products.data.items) || []).map((p) => ({
        value: p.id,
        label: `${p.code} ${(p.translations.en && p.translations.en.name) || ''}`,
      })),
    [products.data],
  );
  const machineOptions = useMemo(
    () =>
      ((machines.data && machines.data.items) || []).map((m) => ({
        value: m.id,
        label: `${m.code} ${m.name}`,
      })),
    [machines.data],
  );

  const exponent = exponentOf(values.countryId);
  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validatePromotion(values, exponent);
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length) return;
    const body = toPromotionPayload(values, exponent, { editing });
    const result = editing ? await update({ id: promotion.id, ...body }) : await create(body);
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(apiError.fieldErrors);
      dispatch(
        pushToast(
          'error',
          apiError.reason ? t(`promotions.errors.${apiError.reason}`) : errorMessage(t, apiError),
        ),
      );
      return;
    }
    dispatch(
      pushToast('success', t(editing ? 'promotions.toasts.saved' : 'promotions.toasts.created')),
    );
    onClose();
  };

  return (
    <Drawer
      open
      title={t(editing ? 'promotions.drawer.editTitle' : 'promotions.drawer.createTitle')}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {used && (
          <p className="rounded-md bg-warn/10 px-3 py-2 text-xs text-warn">
            {t('promotions.usedNote', { count: promotion.usedCount })}
          </p>
        )}
        <FormField id="promo-name" label={t('promotions.fields.name')} error={errors.name} required>
          <input
            id="promo-name"
            value={values.name}
            onChange={(e) => set('name')(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        <SelectField
          id="promo-kind"
          label={t('promotions.fields.kind')}
          value={values.kind}
          onChange={set('kind')}
          options={['AUTOMATIC', 'CODE'].map((k) => ({
            value: k,
            label: t(`promotions.kind.${k}`),
          }))}
          disabled={editing}
          hint={t(`promotions.kindHint.${values.kind}`)}
        />
        <SelectField
          id="promo-country"
          label={t('promotions.fields.country')}
          value={values.countryId}
          onChange={(v) => setValues((s) => ({ ...s, countryId: v, machineIds: [] }))}
          options={countries.options}
          placeholder={t('common.select')}
          error={errors.countryId}
          disabled={editing}
          required
        />
        {values.kind === 'CODE' && (
          <FormField
            id="promo-code"
            label={t('promotions.fields.code')}
            error={errors.code}
            required
          >
            <input
              id="promo-code"
              value={values.code}
              disabled={used}
              onChange={(e) => set('code')(e.target.value.toUpperCase())}
              aria-invalid={Boolean(errors.code)}
              className={`${inputClass} ltr-text font-mono uppercase`}
            />
          </FormField>
        )}
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            id="promo-type"
            label={t('promotions.fields.type')}
            value={values.type}
            onChange={set('type')}
            options={['PERCENT', 'FIXED'].map((k) => ({
              value: k,
              label: t(`promotions.type.${k}`),
            }))}
            disabled={used}
          />
          {values.type === 'PERCENT' ? (
            <FormField
              id="promo-percent"
              label={t('promotions.fields.percent')}
              error={errors.percent}
              required
            >
              <input
                id="promo-percent"
                inputMode="numeric"
                value={values.percent}
                disabled={used}
                onChange={(e) => set('percent')(e.target.value)}
                className={`${inputClass} ltr-text`}
              />
            </FormField>
          ) : (
            <FormField
              id="promo-amount"
              label={t('promotions.fields.amount')}
              error={errors.amount}
              required
            >
              <input
                id="promo-amount"
                inputMode="decimal"
                value={values.amount}
                disabled={used}
                onChange={(e) => set('amount')(e.target.value)}
                className={`${inputClass} ltr-text`}
              />
            </FormField>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="promo-starts" label={t('promotions.fields.startsAt')}>
            <input
              id="promo-starts"
              type="datetime-local"
              value={values.startsAt}
              onChange={(e) => set('startsAt')(e.target.value)}
              className={inputClass}
            />
          </FormField>
          <FormField id="promo-ends" label={t('promotions.fields.endsAt')} error={errors.endsAt}>
            <input
              id="promo-ends"
              type="datetime-local"
              value={values.endsAt}
              onChange={(e) => set('endsAt')(e.target.value)}
              className={inputClass}
            />
          </FormField>
        </div>
        {values.kind === 'CODE' && (
          <>
            <FormField
              id="promo-max"
              label={t('promotions.fields.maxUses')}
              hint={t('promotions.hints.maxUses')}
              error={errors.maxUses}
            >
              <input
                id="promo-max"
                inputMode="numeric"
                value={values.maxUses}
                onChange={(e) => set('maxUses')(e.target.value)}
                className={`${inputClass} ltr-text`}
              />
            </FormField>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={values.oncePerCustomer}
                onChange={(e) => set('oncePerCustomer')(e.target.checked)}
              />
              {t('promotions.fields.oncePerCustomer')}
            </label>
          </>
        )}
        <TargetPicker
          id="promo-products"
          label={t('promotions.fields.products')}
          hint={t('promotions.hints.all')}
          options={productOptions}
          value={values.productIds}
          onChange={set('productIds')}
        />
        {values.countryId && (
          <TargetPicker
            id="promo-machines"
            label={t('promotions.fields.machines')}
            hint={t('promotions.hints.all')}
            options={machineOptions}
            value={values.machineIds}
            onChange={set('machineIds')}
          />
        )}
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={values.isActive}
            onChange={(e) => set('isActive')(e.target.checked)}
          />
          {t('promotions.fields.isActive')}
        </label>
        <div className="flex gap-2">
          <Button type="submit" loading={creating || saving}>
            {editing ? t('common.save') : t('common.create')}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
