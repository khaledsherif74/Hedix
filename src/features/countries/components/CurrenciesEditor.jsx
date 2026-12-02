import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { inputClass } from '../../../components/FormField';
import { emptyCurrency } from '../countryForm';

export default function CurrenciesEditor({ value, onChange, errors, disabled }) {
  const { t } = useTranslation();

  const update = (index, patch) =>
    onChange(value.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  const setDefault = (index) => onChange(value.map((c, i) => ({ ...c, isDefault: i === index })));
  const remove = (index) => onChange(value.filter((_, i) => i !== index));
  const add = () => onChange([...value, emptyCurrency(value.length === 0)]);

  return (
    <div className="space-y-3">
      {value.map((c, i) => {
        const codeError = errors[`currencies.${i}.currencyCode`];
        const expError = errors[`currencies.${i}.minorUnitExponent`];
        return (
          <div key={i} className="grid grid-cols-[1fr_5rem_auto_auto] items-start gap-2">
            <div>
              <input
                aria-label={t('countries.drawer.currencyCode')}
                placeholder="EGP"
                maxLength={3}
                dir="ltr"
                disabled={disabled}
                value={c.currencyCode}
                onChange={(e) => update(i, { currencyCode: e.target.value.toUpperCase() })}
                aria-invalid={Boolean(codeError)}
                className={inputClass}
              />
              {codeError && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {codeError}
                </p>
              )}
            </div>
            <div>
              <input
                aria-label={t('countries.drawer.exponent')}
                type="number"
                min={0}
                max={4}
                dir="ltr"
                disabled={disabled}
                value={c.minorUnitExponent}
                onChange={(e) => update(i, { minorUnitExponent: e.target.value })}
                aria-invalid={Boolean(expError)}
                className={inputClass}
              />
              {expError && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {expError}
                </p>
              )}
            </div>
            <label className="flex items-center gap-1.5 pt-2 text-sm text-ink">
              <input
                type="radio"
                name="default-currency"
                disabled={disabled}
                checked={c.isDefault}
                onChange={() => setDefault(i)}
              />
              {t('countries.drawer.default')}
            </label>
            {!disabled && (
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label={t('common.remove')}
                className="rounded-md p-2 text-subtle hover:bg-canvas hover:text-danger"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}
      {errors.currencies && (
        <p role="alert" className="text-xs text-danger">
          {errors.currencies}
        </p>
      )}
      {!disabled && (
        <Button variant="secondary" onClick={add}>
          <Plus size={16} aria-hidden="true" />
          {t('countries.drawer.addCurrency')}
        </Button>
      )}
    </div>
  );
}
