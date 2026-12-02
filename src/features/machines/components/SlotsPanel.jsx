import { useState } from 'react';
import { Plus, Plug } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import EmptyState from '../../../components/EmptyState';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import StatusBadge from '../../../components/StatusBadge';
import { useAddSlotsMutation, useUpdateSlotMutation } from '../api';
import { buildSlotUpdate, toSlotRequest, validateSlotRequest } from '../machineForm';
import { SLOT_STATUSES, SLOT_TONE, buildGrid, canChangeSlotStatus } from '../machineRules';
import { useRun } from '../useRun';
import Section from './Section';

function AddSlotsDrawer({ machine, onClose }) {
  const { t } = useTranslation();
  const run = useRun();
  const [values, setValues] = useState({ count: '12', columns: '4' });
  const [errors, setErrors] = useState({});
  const [addSlots, { isLoading }] = useAddSlotsMutation();

  const submit = async (e) => {
    e.preventDefault();
    const clientErrors = validateSlotRequest(values);
    setErrors(Object.fromEntries(Object.entries(clientErrors).map(([k, v]) => [k, t(v)])));
    if (Object.keys(clientErrors).length > 0) return;
    const data = await run(
      addSlots({ id: machine.id, ...toSlotRequest(values) }),
      'machines.toasts.slotsAdded',
    );
    if (data) onClose();
  };

  return (
    <Drawer open title={t('machines.slots.addTitle')} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-subtle">{t('machines.slots.addHelp')}</p>
        <FormField id="slot-count" label={t('machines.slots.count')} error={errors.count} required>
          <input
            id="slot-count"
            inputMode="numeric"
            dir="ltr"
            value={values.count}
            onChange={(e) => setValues((v) => ({ ...v, count: e.target.value }))}
            aria-invalid={Boolean(errors.count)}
            className={inputClass}
          />
        </FormField>
        <FormField
          id="slot-columns"
          label={t('machines.slots.columns')}
          hint={t('machines.slots.columnsHint')}
          error={errors.columns}
        >
          <input
            id="slot-columns"
            inputMode="numeric"
            dir="ltr"
            value={values.columns}
            onChange={(e) => setValues((v) => ({ ...v, columns: e.target.value }))}
            aria-invalid={Boolean(errors.columns)}
            className={inputClass}
          />
        </FormField>
        <div className="flex gap-2">
          <Button type="submit" loading={isLoading}>
            {t('machines.slots.addConfirm')}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}

function SlotDrawer({ machine, slot, canWrite, editable, onClose }) {
  const { t } = useTranslation();
  const run = useRun();
  const [values, setValues] = useState({
    status: slot.status,
    reason: '',
    rowIndex: slot.rowIndex === null ? '' : String(slot.rowIndex),
    colIndex: slot.colIndex === null ? '' : String(slot.colIndex),
  });
  const [errors, setErrors] = useState({});
  const [updateSlot, { isLoading }] = useUpdateSlotMutation();
  const canStatus = canWrite && canChangeSlotStatus(machine.status);
  const needsReason = values.status !== slot.status && values.status !== 'AVAILABLE';

  const submit = async (e) => {
    e.preventDefault();
    const { body, errors: found } = buildSlotUpdate(slot, values, {
      canMove: canWrite && editable,
    });
    setErrors(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, t(v)])));
    if (Object.keys(found).length > 0) return;
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    const data = await run(
      updateSlot({ id: machine.id, slotId: slot.id, ...body }),
      'machines.toasts.slotUpdated',
    );
    if (data) onClose();
  };

  return (
    <Drawer open title={t('machines.slots.editTitle', { code: slot.code })} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-subtle">{t('machines.slots.publicCode')}</dt>
            <dd className="ltr-text font-mono text-ink">{slot.publicCode}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('machines.slots.actuator')}</dt>
            <dd className="ltr-text font-mono text-ink">
              {slot.actuator
                ? `${slot.actuator.deviceCode} / ${slot.actuator.outputChannel}`
                : t('machines.slots.unmapped')}
            </dd>
          </div>
        </dl>
        <SelectField
          id="slot-status"
          label={t('machines.slots.status')}
          value={values.status}
          onChange={(v) => setValues((s) => ({ ...s, status: v }))}
          options={SLOT_STATUSES.map((s) => ({ value: s, label: t(`machines.slotStatus.${s}`) }))}
          disabled={!canStatus}
        />
        {needsReason && (
          <FormField
            id="slot-reason"
            label={t('machines.reason.label')}
            error={errors.reason}
            required
          >
            <input
              id="slot-reason"
              maxLength={255}
              value={values.reason}
              onChange={(e) => setValues((v) => ({ ...v, reason: e.target.value }))}
              aria-invalid={Boolean(errors.reason)}
              className={inputClass}
            />
          </FormField>
        )}
        <div className="grid grid-cols-2 gap-3">
          <FormField id="slot-row" label={t('machines.slots.row')} error={errors.position}>
            <input
              id="slot-row"
              inputMode="numeric"
              dir="ltr"
              disabled={!(canWrite && editable)}
              value={values.rowIndex}
              onChange={(e) => setValues((v) => ({ ...v, rowIndex: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField id="slot-col" label={t('machines.slots.col')}>
            <input
              id="slot-col"
              inputMode="numeric"
              dir="ltr"
              disabled={!(canWrite && editable)}
              value={values.colIndex}
              onChange={(e) => setValues((v) => ({ ...v, colIndex: e.target.value }))}
              className={inputClass}
            />
          </FormField>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <Button type="submit" loading={isLoading}>
              {t('common.save')}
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

const CELL_TONE = {
  AVAILABLE: 'border-ok/40 bg-ok/10',
  FAULTED: 'border-danger/40 bg-danger/10',
  DISABLED: 'border-line bg-canvas opacity-70',
};

function SlotCell({ slot, onOpen }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => onOpen(slot)}
      aria-label={`${slot.code} · ${t(`machines.slotStatus.${slot.status}`)}`}
      className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-xs ${CELL_TONE[slot.status]} focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50`}
    >
      <span className="ltr-text font-mono font-semibold text-ink">{slot.code}</span>
      <Plug
        size={12}
        className={slot.actuator ? 'text-ok' : 'text-subtle'}
        aria-label={slot.actuator ? t('machines.slots.mapped') : t('machines.slots.unmapped')}
      />
    </button>
  );
}

export default function SlotsPanel({ machine, canWrite, editable }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(null);
  const grid = buildGrid(machine.slots);
  const current = open ? machine.slots.find((s) => s.id === open) : null;

  return (
    <Section
      title={t('machines.slots.title')}
      action={
        canWrite &&
        editable && (
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" />
            {t('machines.slots.add')}
          </Button>
        )
      }
    >
      {machine.slots.length === 0 ? (
        <EmptyState title={t('machines.slots.empty')} hint={t('machines.slots.emptyHint')} />
      ) : (
        <>
          {grid.rows > 0 && (
            <div className="overflow-x-auto" dir="ltr">
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(4.5rem, 1fr))` }}
              >
                {grid.cells.flatMap((row, r) =>
                  row.map((cell, c) =>
                    cell ? (
                      <SlotCell key={cell.id} slot={cell} onOpen={(s) => setOpen(s.id)} />
                    ) : (
                      <div
                        key={`${r}-${c}`}
                        className="min-h-16 rounded-md border border-dashed border-line"
                      />
                    ),
                  ),
                )}
              </div>
            </div>
          )}
          {grid.unplaced.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-subtle">{t('machines.slots.unplaced')}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                {grid.unplaced.map((s) => (
                  <SlotCell key={s.id} slot={s} onOpen={(x) => setOpen(x.id)} />
                ))}
              </div>
            </div>
          )}
          <div className="overflow-x-auto rounded-md border border-line">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-subtle">
                  <th className="px-3 py-2 text-start font-medium">{t('machines.slots.code')}</th>
                  <th className="px-3 py-2 text-start font-medium">
                    {t('machines.slots.position')}
                  </th>
                  <th className="px-3 py-2 text-start font-medium">
                    {t('machines.slots.actuator')}
                  </th>
                  <th className="px-3 py-2 text-start font-medium">{t('machines.slots.status')}</th>
                </tr>
              </thead>
              <tbody>
                {machine.slots.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setOpen(s.id)}
                    className="cursor-pointer border-b border-line last:border-0 hover:bg-canvas"
                  >
                    <td className="ltr-text px-3 py-2 font-mono text-xs">{s.code}</td>
                    <td className="ltr-text px-3 py-2 text-xs text-subtle">
                      {s.rowIndex === null ? '—' : `${s.rowIndex}, ${s.colIndex}`}
                    </td>
                    <td className="ltr-text px-3 py-2 font-mono text-xs">
                      {s.actuator ? `${s.actuator.deviceCode} / ${s.actuator.outputChannel}` : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge tone={SLOT_TONE[s.status]}>
                        {t(`machines.slotStatus.${s.status}`)}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {adding && <AddSlotsDrawer machine={machine} onClose={() => setAdding(false)} />}
      {current && (
        <SlotDrawer
          key={current.id}
          machine={machine}
          slot={current}
          canWrite={canWrite}
          editable={editable}
          onClose={() => setOpen(null)}
        />
      )}
    </Section>
  );
}
