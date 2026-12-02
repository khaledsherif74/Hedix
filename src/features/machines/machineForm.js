const MACHINE_CODE = /^[A-Z]{2}-[0-9]{3,6}$/;
const CHILD_CODE = /^[A-Z0-9][A-Z0-9_-]{0,31}$/;
const KIND = /^[A-Z][A-Z0-9_]{1,31}$/;

export const emptyMachine = { code: '', name: '', locationId: '', notes: '' };

export const machineToValues = (m) => ({
  code: m.code,
  name: m.name,
  locationId: m.location ? m.location.id : '',
  notes: m.notes || '',
});

export function validateMachine(values, { isNew, countryCode }) {
  const errors = {};
  if (!values.locationId) errors.locationId = 'machines.errors.locationRequired';
  if (isNew) {
    const code = values.code.trim().toUpperCase();
    if (!MACHINE_CODE.test(code)) errors.code = 'machines.errors.codeFormat';
    else if (countryCode && !code.startsWith(`${countryCode}-`)) {
      errors.code = 'machines.errors.codePrefix';
    }
  }
  if (!values.name.trim()) errors.name = 'machines.errors.nameRequired';
  return errors;
}

export function toMachinePayload(values, { isNew }) {
  const base = {
    name: values.name.trim(),
    locationId: values.locationId,
    notes: values.notes.trim() || null,
  };
  return isNew ? { code: values.code.trim().toUpperCase(), ...base } : base;
}

export function buildMachineUpdate(machine, values) {
  const next = toMachinePayload(values, { isNew: false });
  const body = {};
  if (next.name !== machine.name) body.name = next.name;
  if (next.locationId !== (machine.location && machine.location.id))
    body.locationId = next.locationId;
  if (next.notes !== (machine.notes || null)) body.notes = next.notes;
  return body;
}

export function validateDeviceCode(value) {
  return CHILD_CODE.test(value.trim().toUpperCase()) ? null : 'machines.errors.deviceCode';
}

export function validateSlotRequest({ count, columns }) {
  const errors = {};
  const n = Number(count);
  if (!Number.isInteger(n) || n < 1 || n > 200) errors.count = 'machines.errors.countRange';
  if (columns !== '' && columns !== undefined) {
    const c = Number(columns);
    if (!Number.isInteger(c) || c < 1 || c > 50) errors.columns = 'machines.errors.columnsRange';
  }
  return errors;
}

export function toSlotRequest({ count, columns }) {
  const body = { count: Number(count) };
  if (columns !== '' && columns !== undefined) body.columns = Number(columns);
  return body;
}

export function validateSensor(values) {
  const errors = {};
  if (!values.deviceId) errors.deviceId = 'machines.errors.deviceRequired';
  if (!KIND.test(values.kind.trim().toUpperCase())) errors.kind = 'machines.errors.kindFormat';
  if (!CHILD_CODE.test(values.channel.trim().toUpperCase())) {
    errors.channel = 'machines.errors.channelFormat';
  }
  return errors;
}

export const toSensorPayload = (values) => ({
  deviceId: values.deviceId,
  slotId: values.slotId || null,
  kind: values.kind.trim().toUpperCase(),
  channel: values.channel.trim().toUpperCase(),
});

export const validateReason = (reason) => (reason.trim() ? null : 'machines.errors.reasonRequired');

const SLOT_REASON = new Set(['FAULTED', 'DISABLED']);

export function buildSlotUpdate(slot, values, { canMove }) {
  const body = {};
  const errors = {};
  if (values.status !== slot.status) {
    body.status = values.status;
    if (SLOT_REASON.has(values.status)) {
      if (!values.reason.trim()) errors.reason = 'machines.errors.reasonRequired';
      else body.reason = values.reason.trim();
    }
  }
  if (canMove) {
    const row = values.rowIndex === '' ? null : Number(values.rowIndex);
    const col = values.colIndex === '' ? null : Number(values.colIndex);
    if ((row === null) !== (col === null)) errors.position = 'machines.errors.positionPair';
    else if (
      row !== null &&
      (!Number.isInteger(row) ||
        row < 0 ||
        row > 999 ||
        !Number.isInteger(col) ||
        col < 0 ||
        col > 999)
    ) {
      errors.position = 'machines.errors.positionRange';
    } else if (row !== slot.rowIndex || col !== slot.colIndex) {
      body.rowIndex = row;
      body.colIndex = col;
    }
  }
  return { body, errors };
}
