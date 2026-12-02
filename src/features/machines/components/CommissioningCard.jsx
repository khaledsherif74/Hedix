import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { pushToast } from '../../ui/uiSlice';
import { useCommissionMachineMutation } from '../api';
import { commissioningProblems, devicesWithoutSecret, problemMessages } from '../machineRules';
import Section from './Section';

function Step({ done, children }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      {done ? (
        <Check size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
      ) : (
        <Circle size={16} className="mt-0.5 shrink-0 text-subtle" aria-hidden="true" />
      )}
      <span className={done ? 'text-subtle' : 'text-ink'}>{children}</span>
    </li>
  );
}

export default function CommissioningCard({ machine, canCommission }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [serverProblems, setServerProblems] = useState([]);
  const [commission, { isLoading }] = useCommissionMachineMutation();

  const problems = commissioningProblems(machine);
  const has = (code) => problems.some((p) => p.code === code);
  const unmapped = problems.filter(
    (p) => p.code === 'SLOT_UNMAPPED' || p.code === 'ACTUATOR_DEVICE_INACTIVE',
  );
  const noSecret = devicesWithoutSecret(machine);
  const ready = problems.length === 0;

  const run = async () => {
    const result = await commission({ id: machine.id });
    if (result.error) {
      const list = problemMessages(result.error.data && result.error.data.error, machine);
      if (list.length > 0) setServerProblems(list);
      else dispatch(pushToast('error', errorMessage(t, getApiError(result.error))));
      return;
    }
    setServerProblems([]);
    dispatch(pushToast('success', t('machines.toasts.commissioned')));
  };

  return (
    <Section title={t('machines.commissioning.title')}>
      <p className="text-sm text-subtle">{t('machines.commissioning.help')}</p>
      <ol className="space-y-2">
        <Step done={!has('NO_ACTIVE_DEVICE')}>{t('machines.commissioning.stepDevice')}</Step>
        <Step done={!has('NO_SLOTS')}>{t('machines.commissioning.stepSlots')}</Step>
        <Step done={!has('NO_SLOTS') && unmapped.length === 0}>
          {t('machines.commissioning.stepMapping')}
          {unmapped.length > 0 && (
            <span className="ltr-text ms-1 font-mono text-xs text-danger">
              {unmapped
                .slice(0, 6)
                .map((p) => p.slotCode)
                .join(', ')}
              {unmapped.length > 6 ? ` +${unmapped.length - 6}` : ''}
            </span>
          )}
        </Step>
        <Step done={noSecret.length === 0 && machine.devices.length > 0}>
          {t('machines.commissioning.stepSecret')}{' '}
          <span className="text-xs text-subtle">({t('machines.commissioning.optional')})</span>
        </Step>
      </ol>
      {serverProblems.length > 0 && (
        <ul role="alert" className="list-disc space-y-1 ps-5 text-sm text-danger">
          {serverProblems.map((p, i) => (
            <li key={i}>
              {typeof p === 'string'
                ? p
                : t(`machines.problems.${p.code}`, { defaultValue: p.message, slot: p.slotCode })}
            </li>
          ))}
        </ul>
      )}
      {canCommission ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={run} loading={isLoading} disabled={!ready}>
            {t('machines.commissioning.run')}
          </Button>
          <span className="text-sm text-subtle">
            {ready ? t('machines.commissioning.ready') : t('machines.commissioning.notReady')}
          </span>
        </div>
      ) : (
        <p className="text-sm text-subtle">{t('machines.commissioning.needsRight')}</p>
      )}
    </Section>
  );
}
