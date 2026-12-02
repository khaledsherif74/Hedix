import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { inputClass } from '../../../components/FormField';
import { emptyScope } from '../userForm';

export default function ScopesEditor({ value, onChange, countries, locations, disabled, error }) {
  const { t } = useTranslation();
  const update = (i, patch) =>
    onChange(value.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2">
      {value.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
          <select
            aria-label={t('users.fields.country')}
            disabled={disabled}
            value={s.countryId}
            onChange={(e) => update(i, { countryId: e.target.value, locationId: '' })}
            className={inputClass}
          >
            <option value="">{t('common.select')}</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
          <select
            aria-label={t('users.fields.location')}
            disabled={disabled || !s.countryId}
            value={s.locationId}
            onChange={(e) => update(i, { locationId: e.target.value })}
            className={inputClass}
          >
            <option value="">{t('common.wholeCountry')}</option>
            {locations
              .filter((l) => l.countryId === s.countryId)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
          </select>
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
      ))}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {!disabled && (
        <Button variant="secondary" onClick={() => onChange([...value, emptyScope()])}>
          <Plus size={16} aria-hidden="true" />
          {t('users.drawer.addScope')}
        </Button>
      )}
    </div>
  );
}
