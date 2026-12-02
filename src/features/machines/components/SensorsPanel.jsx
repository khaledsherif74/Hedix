import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import StatusBadge from '../../../components/StatusBadge';
import { useAddSensorMutation, useUpdateSensorMutation } from '../api';
import { toSensorPayload, validateSensor } from '../machineForm';
import { useRun } from '../useRun';
import Section from './Section';

const EMPTY = { deviceId: '', slotId: '', kind: '', channel: '' };

export default function SensorsPanel({ machine, canWrite, editable }) {
  const { t } = useTranslation();
  const run = useRun();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [addSensor, { isLoading }] = useAddSensorMutation();
  const [updateSensor] = useUpdateSensorMutation();
  const slotCode = Object.fromEntries(machine.slots.map((s) => [s.id, s.code]));

  const submit = async (e) => {
    e.preventDefault();
    const found = validateSensor(values);
    setErrors(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, t(v)])));
    if (Object.keys(found).length > 0) return;
    const data = await run(
      addSensor({ id: machine.id, ...toSensorPayload(values) }),
      'machines.toasts.sensorAdded',
    );
    if (data) setValues(EMPTY);
  };

  const toggle = (s) =>
    run(
      updateSensor({ id: machine.id, sensorId: s.id, isActive: !s.isActive }),
      'machines.toasts.sensorUpdated',
    );

  return (
    <Section title={t('machines.sensors.title')}>
      <p className="text-sm text-subtle">{t('machines.sensors.help')}</p>
      {machine.sensors.length === 0 ? (
        <EmptyState title={t('machines.sensors.empty')} />
      ) : (
        <ul className="divide-y divide-line rounded-md border border-line">
          {machine.sensors.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="space-y-0.5">
                <p className="ltr-text font-mono text-sm font-semibold text-ink">{s.kind}</p>
                <p className="ltr-text font-mono text-xs text-subtle">
                  {s.deviceCode} / {s.channel}
                  {' · '}
                  {s.slotId ? slotCode[s.slotId] : t('machines.sensors.machineLevel')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={s.isActive ? 'success' : 'neutral'}>
                  {s.isActive ? t('common.active') : t('common.inactive')}
                </StatusBadge>
                {canWrite && editable && (
                  <Button variant="ghost" onClick={() => toggle(s)}>
                    {s.isActive ? t('machines.devices.deactivate') : t('machines.devices.activate')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {canWrite && editable && machine.devices.length > 0 && (
        <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
          <SelectField
            id="sensor-device"
            label={t('machines.sensors.device')}
            value={values.deviceId}
            onChange={(v) => setValues((s) => ({ ...s, deviceId: v }))}
            options={machine.devices.map((d) => ({ value: d.id, label: d.code }))}
            placeholder={t('common.select')}
            error={errors.deviceId}
            required
          />
          <SelectField
            id="sensor-slot"
            label={t('machines.sensors.slot')}
            value={values.slotId}
            onChange={(v) => setValues((s) => ({ ...s, slotId: v }))}
            options={machine.slots.map((s) => ({ value: s.id, label: s.code }))}
            placeholder={t('machines.sensors.machineLevel')}
          />
          <FormField
            id="sensor-kind"
            label={t('machines.sensors.kind')}
            error={errors.kind}
            required
          >
            <input
              id="sensor-kind"
              dir="ltr"
              value={values.kind}
              onChange={(e) => setValues((s) => ({ ...s, kind: e.target.value.toUpperCase() }))}
              placeholder="CHUTE"
              aria-invalid={Boolean(errors.kind)}
              className={inputClass}
            />
          </FormField>
          <FormField
            id="sensor-channel"
            label={t('machines.sensors.channel')}
            error={errors.channel}
            required
          >
            <input
              id="sensor-channel"
              dir="ltr"
              value={values.channel}
              onChange={(e) => setValues((s) => ({ ...s, channel: e.target.value.toUpperCase() }))}
              placeholder="IN-1"
              aria-invalid={Boolean(errors.channel)}
              className={inputClass}
            />
          </FormField>
          <div className="sm:col-span-2">
            <Button type="submit" loading={isLoading}>
              <Plus size={16} aria-hidden="true" />
              {t('machines.sensors.add')}
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
