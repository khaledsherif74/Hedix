import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import Section from '../../machines/components/Section';
import { useGetMachineBoardQuery } from '../api';
import { boardCounts, canUnloadSlot } from '../refillRules';
import SlotBoard from './SlotBoard';
import UnloadDialog from './UnloadDialog';

export default function ContentsPanel({ machineId, canUnload }) {
  const { t, i18n } = useTranslation();
  const { data, error, isLoading, refetch } = useGetMachineBoardQuery(machineId);
  const [selected, setSelected] = useState(null);
  const [unloading, setUnloading] = useState(false);

  if (error) return <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />;
  if (isLoading || !data) return <Splash />;

  const counts = boardCounts(data.slots);
  const current = selected ? data.slots.find((s) => s.id === selected) : null;

  return (
    <Section title={t('refill.contents.title')}>
      <p className="text-sm text-subtle">
        {t(canUnload ? 'refill.contents.helpUnload' : 'refill.contents.help')}
      </p>
      <p className="text-sm text-ink">
        {t('refill.contents.summary', { occupied: counts.OCCUPIED, total: data.slots.length })}
      </p>
      <SlotBoard slots={data.slots} onSelect={(slot) => setSelected(slot.id)} />
      {current && (
        <div
          className="space-y-3 rounded-md border border-line p-4"
          role="region"
          aria-label={current.code}
        >
          <h3 className="text-sm font-semibold text-ink">
            <span className="ltr-text font-mono">{current.code}</span> ·{' '}
            {t(`refill.slotState.${current.state}`)}
          </h3>
          {current.unit ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-subtle">{t('refill.contents.unit')}</dt>
                <dd className="text-ink">
                  <span className="ltr-text font-mono">{current.unit.code}</span>
                  {current.unit.productName ? ` · ${current.unit.productName}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-subtle">{t('refill.contents.loadedAt')}</dt>
                <dd className="text-ink">{formatDateTime(current.assignedAt, i18n.language)}</dd>
              </div>
              <div>
                <dt className="text-xs text-subtle">{t('refill.contents.verification')}</dt>
                <dd className="text-ink">
                  {t(`refill.verification.${current.verificationLevel}`)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-subtle">{t('refill.contents.emptySlot')}</p>
          )}
          {canUnload && canUnloadSlot(current) && (
            <Button variant="danger" onClick={() => setUnloading(true)}>
              {t('refill.unload.action')}
            </Button>
          )}
        </div>
      )}
      {unloading && current && (
        <UnloadDialog
          machineId={machineId}
          slot={current}
          onClose={() => {
            setUnloading(false);
          }}
        />
      )}
    </Section>
  );
}
