import { useTranslation } from 'react-i18next';
import { inputClass } from '../../../components/FormField';
import { utcToZonedInput } from '../../../utils/zonedTime';

const DEFAULT_RULES = { minLeadMinutes: 30, maxDaysAhead: 7, graceMinutes: 15 };

export default function PickupTimeField({
  timeZone,
  rules = DEFAULT_RULES,
  later,
  value,
  onLater,
  onChange,
  error,
}) {
  const { t } = useTranslation();
  const now = Date.now();
  const min = utcToZonedInput(new Date(now + rules.minLeadMinutes * 60000), timeZone);
  const max = utcToZonedInput(new Date(now + rules.maxDaysAhead * 86400000), timeZone);
  const choice = (checked, label, onPick) => (
    <label
      className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-full px-3 text-sm font-semibold ${
        checked ? 'bg-ink text-surface' : 'bg-surface text-ink shadow-card'
      }`}
    >
      <input
        type="radio"
        name="pickup-when"
        checked={checked}
        onChange={onPick}
        className="sr-only"
      />
      {label}
    </label>
  );
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 block text-sm font-medium text-ink">{t('store.reserve.when')}</legend>
      <div className="flex gap-2">
        {choice(!later, t('store.reserve.now'), () => onLater(false))}
        {choice(later, t('store.reserve.later'), () => {
          onLater(true);
          if (!value) onChange(min);
        })}
      </div>
      {later && (
        <div className="space-y-1">
          <label htmlFor="pickup-at" className="block text-sm text-ink">
            {t('store.reserve.time')}
          </label>
          <input
            id="pickup-at"
            type="datetime-local"
            value={value}
            min={min}
            max={max}
            step={900}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={Boolean(error)}
            className={`${inputClass} ltr-text`}
          />
          <p className="text-xs text-subtle">
            {t('store.reserve.hint', { zone: timeZone, grace: rules.graceMinutes })}
          </p>
          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}
