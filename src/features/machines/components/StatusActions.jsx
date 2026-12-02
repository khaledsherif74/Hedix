import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { pushToast } from '../../ui/uiSlice';
import { useSetMachineStatusMutation } from '../api';
import { problemMessages, statusNeedsReason, statusTargets } from '../machineRules';
import ReasonDialog from './ReasonDialog';

const VARIANT = { MAINTENANCE: 'secondary', ACTIVE: 'primary', RETIRED: 'danger' };

export default function StatusActions({ machine }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [target, setTarget] = useState(null);
  const [problems, setProblems] = useState([]);
  const [setStatus, { isLoading }] = useSetMachineStatusMutation();
  const targets = statusTargets(machine.status);
  if (targets.length === 0) return null;

  const close = () => {
    setTarget(null);
    setProblems([]);
  };

  const submit = async (reason) => {
    const result = await setStatus({
      id: machine.id,
      status: target,
      ...(statusNeedsReason(target) ? { reason } : {}),
    });
    if (result.error) {
      const list = problemMessages(result.error.data && result.error.data.error, machine);
      if (list.length > 0) setProblems(list);
      else dispatch(pushToast('error', errorMessage(t, getApiError(result.error))));
      return;
    }
    dispatch(pushToast('success', t('machines.toasts.statusChanged')));
    close();
  };

  return (
    <>
      {targets.map((s) => (
        <Button key={s} variant={VARIANT[s]} onClick={() => setTarget(s)}>
          {t(`machines.actions.${s}`)}
        </Button>
      ))}
      {target && (
        <ReasonDialog
          title={t(`machines.statusDialog.${target}.title`, { code: machine.code })}
          message={t(`machines.statusDialog.${target}.message`)}
          confirmLabel={t(`machines.actions.${target}`)}
          danger={target === 'RETIRED'}
          needsReason={statusNeedsReason(target)}
          problems={problems}
          loading={isLoading}
          onConfirm={submit}
          onCancel={close}
        />
      )}
    </>
  );
}
