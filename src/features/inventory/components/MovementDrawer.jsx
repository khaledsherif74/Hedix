import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useMoveUnitsMutation } from '../api';
import {
  MANUAL_MOVEMENTS,
  movementProblems,
  toMovementPayload,
  validateMovement,
} from '../inventoryForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function MovementDrawer({ type, units, onClose, onDone }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const rule = MANUAL_MOVEMENTS[type];
  const warehouses = useWarehouseOptions({ onlyActive: true });
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [problems, setProblems] = useState([]);
  const [moveUnits, { isLoading }] = useMoveUnitsMutation();

  const options = warehouses.options.filter(
    (o) => !units.some((u) => u.warehouse && u.warehouse.id === o.value),
  );

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateMovement({ type, toWarehouseId, reason });
    setErrors(translateErrors(t, clientErrors));
    setProblems([]);
    if (Object.keys(clientErrors).length > 0) return;
    const result = await moveUnits(
      toMovementPayload({ type, unitIds: units.map((u) => u.id), toWarehouseId, reason }),
    );
    if (result.error) {
      setProblems(movementProblems(result.error));
      dispatch(pushToast('error', errorMessage(t, getApiError(result.error))));
      return;
    }
    dispatch(pushToast('success', t('inventory.toasts.moved', { count: result.data.count })));
    onDone();
  };

  return (
    <Drawer open title={`${t(`inventory.types.${type}`)} (${units.length})`} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <p className="text-sm text-subtle">{t('inventory.movement.allOrNothing')}</p>
        {rule.needsWarehouse && (
          <SelectField
            id="mv-warehouse"
            label={t('inventory.movement.destination')}
            value={toWarehouseId}
            onChange={setToWarehouseId}
            options={options}
            placeholder={t('common.select')}
            error={errors.toWarehouseId}
            required
          />
        )}
        <FormField
          id="mv-reason"
          label={t('inventory.movement.reason')}
          error={errors.reason}
          required={rule.needsReason}
        >
          <input
            id="mv-reason"
            maxLength={255}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={Boolean(errors.reason)}
            className={inputClass}
          />
        </FormField>
        {problems.length > 0 && (
          <div role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm">
            <p className="mb-1 font-medium text-danger">{t('inventory.movement.problems')}</p>
            <ul className="space-y-0.5 text-ink">
              {problems.map((p) => (
                <li key={p.unitId}>
                  <span className="ltr-text font-mono text-xs">{p.code}</span>: {p.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-2">
          <Button type="submit" loading={isLoading}>
            {t('inventory.movement.apply')}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
