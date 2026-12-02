import { useState } from 'react';
import { KeyRound, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import EmptyState from '../../../components/EmptyState';
import FormField, { inputClass } from '../../../components/FormField';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import {
  useAddDeviceMutation,
  useIssueDeviceSecretMutation,
  useUpdateDeviceMutation,
} from '../api';
import { validateDeviceCode } from '../machineForm';
import { canIssueSecret } from '../machineRules';
import { useRun } from '../useRun';
import SecretDialog from './SecretDialog';
import Section from './Section';

export default function DevicesPanel({ machine, canWrite, canCommission, editable }) {
  const { t, i18n } = useTranslation();
  const run = useRun();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [secretView, setSecretView] = useState(null);
  const [rotate, setRotate] = useState(null);
  const [addDevice, addState] = useAddDeviceMutation();
  const [updateDevice] = useUpdateDeviceMutation();
  const [issueSecret, { reset }] = useIssueDeviceSecretMutation();

  const onAdd = async (e) => {
    e.preventDefault();
    const key = validateDeviceCode(code);
    setError(key ? t(key) : '');
    if (key) return;
    const data = await run(
      addDevice({ id: machine.id, code: code.trim().toUpperCase() }),
      'machines.toasts.deviceAdded',
    );
    if (data) setCode('');
  };

  const toggle = (device) =>
    run(
      updateDevice({ id: machine.id, deviceId: device.id, isActive: !device.isActive }),
      'machines.toasts.deviceUpdated',
    );

  const issue = async (device) => {
    setRotate(null);
    const result = await issueSecret({ id: machine.id, deviceId: device.id });
    reset();
    const data = await run(Promise.resolve(result));
    if (data && data.secret) {
      setSecretView({ deviceId: device.id, deviceCode: device.code, secret: data.secret });
    }
  };

  return (
    <Section title={t('machines.devices.title')}>
      <p className="text-sm text-subtle">{t('machines.devices.help')}</p>
      {machine.devices.length === 0 ? (
        <EmptyState title={t('machines.devices.empty')} />
      ) : (
        <ul className="divide-y divide-line rounded-md border border-line">
          {machine.devices.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="space-y-1">
                <p className="ltr-text font-mono text-sm font-semibold text-ink">{d.code}</p>
                <p className="text-xs text-subtle">
                  {d.hasSecret
                    ? t('machines.devices.secretIssued', {
                        date: formatDateTime(d.secretRotatedAt, i18n.language),
                      })
                    : t('machines.devices.noSecret')}
                  {' · '}
                  {d.lastSeenAt
                    ? t('machines.devices.lastSeen', {
                        date: formatDateTime(d.lastSeenAt, i18n.language),
                      })
                    : t('machines.devices.neverSeen')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={d.isActive ? 'success' : 'neutral'}>
                  {d.isActive ? t('common.active') : t('common.inactive')}
                </StatusBadge>
                {canCommission && canIssueSecret(machine.status) && (
                  <Button
                    variant="secondary"
                    onClick={() => (d.hasSecret ? setRotate(d) : issue(d))}
                  >
                    <KeyRound size={14} aria-hidden="true" />
                    {d.hasSecret ? t('machines.devices.rotate') : t('machines.devices.issue')}
                  </Button>
                )}
                {canWrite && editable && (
                  <Button variant="ghost" onClick={() => toggle(d)}>
                    {d.isActive ? t('machines.devices.deactivate') : t('machines.devices.activate')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {canWrite && editable && (
        <form onSubmit={onAdd} noValidate className="flex flex-wrap items-end gap-2">
          <div className="w-48">
            <FormField id="device-code" label={t('machines.devices.code')} error={error}>
              <input
                id="device-code"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CTRL-1"
                aria-invalid={Boolean(error)}
                className={inputClass}
              />
            </FormField>
          </div>
          <Button type="submit" loading={addState.isLoading}>
            <Plus size={16} aria-hidden="true" />
            {t('machines.devices.add')}
          </Button>
        </form>
      )}
      <ConfirmDialog
        open={Boolean(rotate)}
        title={t('machines.devices.rotateTitle', { code: rotate ? rotate.code : '' })}
        message={t('machines.devices.rotateMessage')}
        confirmLabel={t('machines.devices.rotate')}
        onConfirm={() => issue(rotate)}
        onCancel={() => setRotate(null)}
      />
      {secretView && <SecretDialog {...secretView} onClose={() => setSecretView(null)} />}
    </Section>
  );
}
