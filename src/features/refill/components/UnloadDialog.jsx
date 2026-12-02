import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useRun } from '../../machines/useRun';
import { useUnloadSlotMutation } from '../api';
import { validateUnload } from '../refillRules';

export default function UnloadDialog({ machineId, slot, onClose }) {
  const { t } = useTranslation();
  const run = useRun();
  const warehouses = useWarehouseOptions({ onlyActive: true });
  const [unload, { isLoading }] = useUnloadSlotMutation();
  const [values, setValues] = useState({ warehouseId: '', reason: '' });
  const [errors, setErrors] = useState({});
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    if (ref.current) ref.current.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const found = validateUnload(values);
    setErrors(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, t(v)])));
    if (Object.keys(found).length > 0) return;
    const data = await run(
      unload({
        machineId,
        slotId: slot.id,
        warehouseId: values.warehouseId,
        reason: values.reason.trim(),
      }),
      'refill.unload.toast',
    );
    if (data) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={t('refill.unload.title', { code: slot.code })}
        tabIndex={-1}
        onSubmit={submit}
        noValidate
        className="relative w-full max-w-md space-y-3 rounded-lg border border-line bg-surface p-5 shadow-xl outline-none"
      >
        <h2 className="text-base font-semibold text-ink">
          {t('refill.unload.title', { code: slot.code })}
        </h2>
        <p className="text-sm text-subtle">
          {t('refill.unload.message', {
            unit: slot.unit ? slot.unit.code : '',
            product: slot.unit && slot.unit.productName ? slot.unit.productName : '',
          })}
        </p>
        <SelectField
          id="unload-warehouse"
          label={t('refill.unload.warehouse')}
          value={values.warehouseId}
          onChange={(v) => setValues((s) => ({ ...s, warehouseId: v }))}
          options={warehouses.options}
          placeholder={t('common.select')}
          error={errors.warehouseId}
          required
        />
        <FormField
          id="unload-reason"
          label={t('machines.reason.label')}
          error={errors.reason}
          required
        >
          <input
            id="unload-reason"
            maxLength={255}
            value={values.reason}
            onChange={(e) => setValues((s) => ({ ...s, reason: e.target.value }))}
            aria-invalid={Boolean(errors.reason)}
            className={inputClass}
          />
        </FormField>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="danger" loading={isLoading}>
            {t('refill.unload.confirm')}
          </Button>
        </div>
      </form>
    </div>
  );
}
