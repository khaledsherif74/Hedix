import { useTranslation } from 'react-i18next';
import { suggestsNextSlot } from '../staffRules';

export default function OutcomeBanner({ outcome, onRetry, onNextSlot, onDismiss, busy }) {
  const { t } = useTranslation();
  if (!outcome) return null;

  let text;
  if (outcome.kind === 'network') text = t('refillApp.banner.network');
  else if (outcome.kind === 'refused') {
    text = t(`refill.reasons.${outcome.reason}`, { defaultValue: outcome.message });
  } else text = outcome.message || t('refillApp.banner.other');

  return (
    <div role="alert" className="space-y-3 rounded-lg bg-danger/10 p-4">
      <p className="text-base font-semibold text-danger">{text}</p>
      <div className="flex flex-wrap gap-2">
        {outcome.kind === 'network' && (
          <button
            type="button"
            onClick={onRetry}
            disabled={busy}
            className="min-h-12 rounded-full bg-danger px-5 text-base font-semibold text-white disabled:opacity-50"
          >
            {t('refillApp.banner.retry')}
          </button>
        )}
        {outcome.kind === 'refused' && onNextSlot && suggestsNextSlot(outcome.reason) && (
          <button
            type="button"
            onClick={onNextSlot}
            disabled={busy}
            className="min-h-12 rounded-full bg-brand px-5 text-base font-semibold text-brand-ink disabled:opacity-50"
          >
            {t('refillApp.banner.nextSlot')}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-12 rounded-full border border-line bg-surface px-5 text-base text-ink"
        >
          {t('refillApp.banner.dismiss')}
        </button>
      </div>
    </div>
  );
}
