export const UNIT_STATUSES = [
  'IN_WAREHOUSE',
  'IN_SLOT',
  'HELD',
  'RESERVED',
  'SOLD',
  'DAMAGED',
  'LOST',
];
export const MOVEMENT_TYPES = ['RECEIVED', 'TRANSFERRED', 'DAMAGED', 'LOST', 'FOUND', 'RESTORED'];
export const MAX_RECEIPT_QUANTITY = 500;
export const MAX_MOVEMENT_UNITS = 200;

export const MANUAL_MOVEMENTS = {
  TRANSFERRED: { from: 'IN_WAREHOUSE', needsWarehouse: true, needsReason: false },
  DAMAGED: { from: 'IN_WAREHOUSE', needsWarehouse: false, needsReason: true },
  LOST: { from: 'IN_WAREHOUSE', needsWarehouse: false, needsReason: true },
  FOUND: { from: 'LOST', needsWarehouse: false, needsReason: false },
  RESTORED: { from: 'DAMAGED', needsWarehouse: false, needsReason: true },
};

export function allowedMovements(units) {
  if (!units || units.length === 0) return [];
  return Object.entries(MANUAL_MOVEMENTS)
    .filter(([, rule]) => units.every((u) => u.status === rule.from))
    .map(([type]) => type);
}

export function validateMovement({ type, toWarehouseId, reason }) {
  const rule = MANUAL_MOVEMENTS[type];
  const errors = {};
  if (!rule) return { type: 'inventory.errors.type' };
  if (rule.needsWarehouse && !toWarehouseId)
    errors.toWarehouseId = 'inventory.errors.warehouseRequired';
  if (rule.needsReason && !(reason && reason.trim()))
    errors.reason = 'inventory.errors.reasonRequired';
  return errors;
}

export function toMovementPayload({ type, unitIds, toWarehouseId, reason }) {
  const rule = MANUAL_MOVEMENTS[type];
  const body = { type, unitIds: [...unitIds] };
  if (rule.needsWarehouse) body.toWarehouseId = toWarehouseId;
  if (reason && reason.trim()) body.reason = reason.trim();
  return body;
}

export function movementProblems(error) {
  const details = error && error.data && error.data.error && error.data.error.details;
  return Array.isArray(details)
    ? details
        .filter((d) => d && d.code)
        .map((d) => ({ unitId: d.unitId, code: d.code, message: d.message }))
    : [];
}

export function toggleId(selected, id) {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function togglePage(selected, pageIds) {
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const next = new Set(selected);
  if (allSelected) pageIds.forEach((id) => next.delete(id));
  else pageIds.forEach((id) => next.add(id));
  return next.size > MAX_MOVEMENT_UNITS ? selected : next;
}

const BATCH_REF = /^[A-Za-z0-9._-]{1,40}$/;

export const emptyReceipt = { warehouseId: '', variantId: '', quantity: '1', batchRef: '' };

export function validateReceipt(values) {
  const errors = {};
  if (!values.warehouseId) errors.warehouseId = 'inventory.errors.warehouseRequired';
  if (!values.variantId) errors.variantId = 'inventory.errors.variantRequired';
  const quantity = Number(values.quantity);
  if (
    values.quantity === '' ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_RECEIPT_QUANTITY
  ) {
    errors.quantity = 'inventory.errors.quantity';
  }
  if (values.batchRef.trim() && !BATCH_REF.test(values.batchRef.trim()))
    errors.batchRef = 'inventory.errors.batchRef';
  return errors;
}

export function toReceiptPayload(values) {
  const body = {
    warehouseId: values.warehouseId,
    variantId: values.variantId,
    quantity: Number(values.quantity),
  };
  if (values.batchRef.trim()) body.batchRef = values.batchRef.trim();
  return body;
}

export const qrSheetHref = ({ batchRef, ids }) =>
  batchRef
    ? `/admin/inventory/qr-sheet?batchRef=${encodeURIComponent(batchRef)}`
    : `/admin/inventory/qr-sheet?ids=${ids.join(',')}`;

export function buildMovementParams({ page, type, warehouseId, batchRef, from, to }) {
  const params = { page, pageSize: 20 };
  if (type) params.type = type;
  if (warehouseId) params.warehouseId = warehouseId;
  if (batchRef && batchRef.trim()) params.batchRef = batchRef.trim();
  if (from) params.from = new Date(`${from}T00:00:00`).toISOString();
  if (to) params.to = new Date(`${to}T23:59:59.999`).toISOString();
  return params;
}
