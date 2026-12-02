export const MACHINE_STATUSES = ['DRAFT', 'ACTIVE', 'MAINTENANCE', 'RETIRED'];
export const CONNECTIVITY = ['UNKNOWN', 'ONLINE', 'OFFLINE'];
export const SLOT_STATUSES = ['AVAILABLE', 'FAULTED', 'DISABLED'];
export const EVENT_TYPES = [
  'HEARTBEAT',
  'COMMAND_RECEIVED',
  'RELEASE_STARTED',
  'LOCK_RELEASED',
  'PRODUCT_DETECTED_AT_CHUTE',
  'RELEASE_CONFIRMED',
  'RELEASE_FAILED',
  'SENSOR_TIMEOUT',
  'ACTUATOR_ERROR',
  'DOOR_OPENED',
  'POWER_RESTORED',
  'MACHINE_ONLINE',
  'MACHINE_OFFLINE',
].filter((e) => e !== 'HEARTBEAT');

export const STATUS_TONE = {
  DRAFT: 'neutral',
  ACTIVE: 'success',
  MAINTENANCE: 'warning',
  RETIRED: 'danger',
};
export const CONNECTIVITY_TONE = { ONLINE: 'success', OFFLINE: 'danger', UNKNOWN: 'neutral' };
export const SLOT_TONE = { AVAILABLE: 'success', FAULTED: 'danger', DISABLED: 'neutral' };

const TRANSITIONS = {
  DRAFT: ['RETIRED'],
  ACTIVE: ['MAINTENANCE', 'RETIRED'],
  MAINTENANCE: ['ACTIVE', 'RETIRED'],
  RETIRED: [],
};
export const statusTargets = (status) => TRANSITIONS[status] || [];
export const statusNeedsReason = (target) => target === 'MAINTENANCE' || target === 'RETIRED';
export const canEditStructure = (status) => status === 'DRAFT' || status === 'MAINTENANCE';
export const canCommission = (status) => status === 'DRAFT';
export const canChangeSlotStatus = (status) => status !== 'RETIRED';
export const canIssueSecret = (status) => status !== 'RETIRED';

export function commissioningProblems(machine) {
  const problems = [];
  const devices = machine.devices || [];
  const slots = machine.slots || [];
  const activeDevice = new Set(devices.filter((d) => d.isActive).map((d) => d.id));
  if (activeDevice.size === 0) problems.push({ code: 'NO_ACTIVE_DEVICE' });
  if (slots.length === 0) problems.push({ code: 'NO_SLOTS' });
  for (const slot of slots) {
    if (slot.status === 'DISABLED') continue;
    if (!slot.actuator) {
      problems.push({ code: 'SLOT_UNMAPPED', slotCode: slot.code, slotId: slot.id });
    } else if (!activeDevice.has(slot.actuator.deviceId)) {
      problems.push({ code: 'ACTUATOR_DEVICE_INACTIVE', slotCode: slot.code, slotId: slot.id });
    }
  }
  return problems;
}

export const devicesWithoutSecret = (machine) =>
  (machine.devices || []).filter((d) => d.isActive && !d.hasSecret);

export function buildGrid(slots) {
  const placed = slots.filter((s) => s.rowIndex !== null && s.colIndex !== null);
  const unplaced = slots.filter((s) => s.rowIndex === null || s.colIndex === null);
  if (placed.length === 0) return { rows: 0, cols: 0, cells: [], unplaced };
  const rows = Math.max(...placed.map((s) => s.rowIndex)) + 1;
  const cols = Math.max(...placed.map((s) => s.colIndex)) + 1;
  const cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => null));
  for (const s of placed) cells[s.rowIndex][s.colIndex] = s;
  return { rows, cols, cells, unplaced };
}

const CHANNEL = /^[A-Z0-9][A-Z0-9_-]{0,31}$/;
export const isChannel = (value) => CHANNEL.test(value);

export const mappingRowsFromMachine = (machine) =>
  (machine.slots || []).map((s) => ({
    slotId: s.id,
    slotCode: s.code,
    slotStatus: s.status,
    deviceId: s.actuator ? s.actuator.deviceId : '',
    outputChannel: s.actuator ? s.actuator.outputChannel : '',
  }));

export function validateMappingRows(rows) {
  const errors = {};
  const used = new Map();
  for (const row of rows) {
    const channel = row.outputChannel.trim().toUpperCase();
    if (!row.deviceId && !channel) continue;
    if (!row.deviceId) errors[row.slotId] = 'machines.errors.deviceRequired';
    else if (!channel) errors[row.slotId] = 'machines.errors.channelRequired';
    else if (!isChannel(channel)) errors[row.slotId] = 'machines.errors.channelFormat';
    else {
      const key = `${row.deviceId}|${channel}`;
      if (used.has(key)) {
        errors[row.slotId] = 'machines.errors.duplicateOutput';
        errors[used.get(key)] = 'machines.errors.duplicateOutput';
      } else used.set(key, row.slotId);
    }
  }
  return errors;
}

export const toMappingPayload = (rows) =>
  rows
    .filter((r) => r.deviceId && r.outputChannel.trim())
    .map((r) => ({
      slotId: r.slotId,
      deviceId: r.deviceId,
      outputChannel: r.outputChannel.trim().toUpperCase(),
    }));

export function mappingChanged(rows, machine) {
  const current = new Map(
    (machine.slots || [])
      .filter((s) => s.actuator)
      .map((s) => [s.id, `${s.actuator.deviceId}|${s.actuator.outputChannel}`]),
  );
  const wanted = new Map(
    toMappingPayload(rows).map((m) => [m.slotId, `${m.deviceId}|${m.outputChannel}`]),
  );
  if (current.size !== wanted.size) return true;
  for (const [slotId, value] of wanted) if (current.get(slotId) !== value) return true;
  return false;
}

export function problemMessages(apiErrorBody, machine) {
  const details = apiErrorBody && apiErrorBody.details;
  if (Array.isArray(details)) return details.map((d) => d.message).filter(Boolean);
  if (details && Array.isArray(details.problems)) {
    const code = new Map(((machine && machine.slots) || []).map((s) => [s.id, s.code]));
    return details.problems.map((p) => ({
      ...p,
      slotCode: p.slotId ? code.get(p.slotId) : undefined,
    }));
  }
  return [];
}
