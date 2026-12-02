import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { useCountryOptions } from '../../countries/hooks';
import { useLocationOptions } from '../../locations/hooks';
import { useCreateMachineMutation, useUpdateMachineMutation } from '../api';
import {
  buildMachineUpdate,
  emptyMachine,
  machineToValues,
  toMachinePayload,
  validateMachine,
} from '../machineForm';
import { useRun } from '../useRun';
import { getApiError } from '../../../utils/apiError';

export default function MachineDrawer({ mode, machine, canWrite, onClose, onCreated }) {
  const { t } = useTranslation();
  const run = useRun();
  const isNew = mode === 'create';
  const locations = useLocationOptions();
  const countries = useCountryOptions();
  const [values, setValues] = useState(machine ? machineToValues(machine) : emptyMachine);
  const [errors, setErrors] = useState({});
  const [createMachine, createState] = useCreateMachineMutation();
  const [updateMachine, updateState] = useUpdateMachineMutation();

  const location = locations.byId[values.locationId];
  const country = location ? countries.byId[location.countryId] : null;
  const countryCode = country ? country.code : '';
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateMachine(values, { isNew, countryCode });
    setErrors(Object.fromEntries(Object.entries(clientErrors).map(([k, v]) => [k, t(v)])));
    if (Object.keys(clientErrors).length > 0) return;

    if (isNew) {
      const pending = createMachine(toMachinePayload(values, { isNew }));
      const data = await run(pending, 'machines.toasts.created');
      if (data && data.id) {
        onClose();
        if (onCreated) onCreated(data);
      }
      return;
    }
    const body = buildMachineUpdate(machine, values);
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    const result = await updateMachine({ id: machine.id, ...body });
    if (result.error) setErrors(getApiError(result.error).fieldErrors);
    await run(Promise.resolve(result), 'machines.toasts.updated');
  };

  const locationOptions = locations.items
    .filter((l) => l.isActive !== false)
    .map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }));
  const disabled = !canWrite;

  return (
    <Drawer
      open
      title={
        isNew
          ? t('machines.drawer.createTitle')
          : t('machines.drawer.editTitle', { code: machine.code })
      }
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {disabled && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
        <SelectField
          id="m-location"
          label={t('machines.fields.location')}
          value={values.locationId}
          onChange={(v) => setValues((s) => ({ ...s, locationId: v }))}
          options={locationOptions}
          placeholder={t('common.select')}
          error={errors.locationId}
          disabled={disabled}
          required
        />
        {isNew ? (
          <FormField
            id="m-code"
            label={t('machines.fields.code')}
            error={errors.code}
            hint={
              countryCode
                ? t('machines.hints.codeWithCountry', { prefix: `${countryCode}-` })
                : t('machines.hints.code')
            }
            required
          >
            <input
              id="m-code"
              dir="ltr"
              value={values.code}
              onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.toUpperCase() }))}
              placeholder={countryCode ? `${countryCode}-001` : 'EG-001'}
              aria-invalid={Boolean(errors.code)}
              className={inputClass}
            />
          </FormField>
        ) : (
          <FormField id="m-code-ro" label={t('machines.fields.code')}>
            <p className="ltr-text font-mono text-sm text-ink">{machine.code}</p>
          </FormField>
        )}
        <FormField id="m-name" label={t('machines.fields.name')} error={errors.name} required>
          <input
            id="m-name"
            disabled={disabled}
            value={values.name}
            maxLength={120}
            onChange={set('name')}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        <FormField id="m-notes" label={t('machines.fields.notes')} error={errors.notes}>
          <textarea
            id="m-notes"
            rows={3}
            maxLength={500}
            disabled={disabled}
            value={values.notes}
            onChange={set('notes')}
            className={inputClass}
          />
        </FormField>
        {canWrite && (
          <div className="flex gap-2">
            <Button type="submit" loading={createState.isLoading || updateState.isLoading}>
              {isNew ? t('common.create') : t('common.save')}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
          </div>
        )}
      </form>
    </Drawer>
  );
}
