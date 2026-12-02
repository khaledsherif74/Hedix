export const SESSION_STATUSES = ['OPEN', 'CLOSED'];
export const SESSION_TONE = { OPEN: 'warning', CLOSED: 'neutral' };
export const ITEM_TONE = {
  PENDING: 'neutral',
  TARGETED: 'warning',
  PLACED: 'success',
  CANCELLED: 'neutral',
};
export const SLOT_STATE_TONE = {
  EMPTY: 'neutral',
  OCCUPIED: 'success',
  TARGETED: 'warning',
  FAULTY: 'danger',
  DISABLED: 'neutral',
};
export const SLOT_STATES = ['EMPTY', 'OCCUPIED', 'TARGETED', 'FAULTY', 'DISABLED'];

export const REJECTION_REASONS = [
  'MACHINE_UNKNOWN',
  'MACHINE_NOT_READY',
  'UNIT_UNKNOWN',
  'UNIT_WRONG_COUNTRY',
  'UNIT_ALREADY_ASSIGNED',
  'UNIT_NOT_AVAILABLE',
  'UNIT_IN_ANOTHER_SESSION',
  'NO_EMPTY_SLOT',
  'SLOT_UNKNOWN',
  'SLOT_OCCUPIED',
  'SLOT_NOT_AVAILABLE',
  'SLOT_TAKEN_BY_OTHER',
  'SLOT_WRONG',
  'ITEM_STATE',
  'SESSION_CLOSED',
  'CHANGED_MEANWHILE',
];

const MISMATCH = new Set([
  'SLOT_WRONG',
  'SLOT_OCCUPIED',
  'SLOT_TAKEN_BY_OTHER',
  'UNIT_ALREADY_ASSIGNED',
]);
export const isMismatch = (scan) => scan.result === 'REJECTED' && MISMATCH.has(scan.reasonCode);

export const reasonRows = (rejectedByReason) =>
  Object.entries(rejectedByReason || {})
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

export const scanTone = (scan) => (scan.result === 'REJECTED' ? 'danger' : 'success');

export function boardCounts(slots) {
  const counts = Object.fromEntries(SLOT_STATES.map((s) => [s, 0]));
  for (const slot of slots || []) if (counts[slot.state] !== undefined) counts[slot.state] += 1;
  return counts;
}

export const canUnloadSlot = (slot) => slot.state === 'OCCUPIED' && Boolean(slot.unit);

export function validateUnload({ warehouseId, reason }) {
  const errors = {};
  if (!warehouseId) errors.warehouseId = 'refill.unload.errors.warehouseRequired';
  if (!reason.trim()) errors.reason = 'machines.errors.reasonRequired';
  return errors;
}
