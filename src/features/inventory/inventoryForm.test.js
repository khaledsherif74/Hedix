import { describe, expect, it } from 'vitest';
import {
  MANUAL_MOVEMENTS,
  MAX_MOVEMENT_UNITS,
  allowedMovements,
  buildMovementParams,
  emptyReceipt,
  movementProblems,
  qrSheetHref,
  toMovementPayload,
  toReceiptPayload,
  toggleId,
  togglePage,
  validateMovement,
  validateReceipt,
} from './inventoryForm';

const u = (status, id = status) => ({ id, status });

describe('allowedMovements', () => {
  it('is empty without a selection', () => {
    expect(allowedMovements([])).toEqual([]);
    expect(allowedMovements(undefined)).toEqual([]);
  });
  it('offers transfer, damaged and lost for units in the warehouse', () => {
    expect(allowedMovements([u('IN_WAREHOUSE', 'a'), u('IN_WAREHOUSE', 'b')]).sort()).toEqual([
      'DAMAGED',
      'LOST',
      'TRANSFERRED',
    ]);
  });
  it('offers found for lost units and restore for damaged units', () => {
    expect(allowedMovements([u('LOST')])).toEqual(['FOUND']);
    expect(allowedMovements([u('DAMAGED')])).toEqual(['RESTORED']);
  });
  it('offers nothing for mixed selections or units outside the warehouse', () => {
    expect(allowedMovements([u('IN_WAREHOUSE'), u('LOST')])).toEqual([]);
    for (const status of ['IN_SLOT', 'HELD', 'RESERVED', 'SOLD'])
      expect(allowedMovements([u(status)])).toEqual([]);
  });
  it('covers exactly the five manual movement types', () => {
    expect(Object.keys(MANUAL_MOVEMENTS).sort()).toEqual([
      'DAMAGED',
      'FOUND',
      'LOST',
      'RESTORED',
      'TRANSFERRED',
    ]);
  });
});

describe('validateMovement and payload', () => {
  it('transfer needs a destination; damaged, lost and restored need a reason', () => {
    expect(
      validateMovement({ type: 'TRANSFERRED', toWarehouseId: '', reason: '' }).toWarehouseId,
    ).toBeDefined();
    expect(validateMovement({ type: 'TRANSFERRED', toWarehouseId: 'w', reason: '' })).toEqual({});
    for (const type of ['DAMAGED', 'LOST', 'RESTORED']) {
      expect(validateMovement({ type, reason: '  ' }).reason).toBeDefined();
      expect(validateMovement({ type, reason: 'x' })).toEqual({});
    }
    expect(validateMovement({ type: 'FOUND' })).toEqual({});
    expect(validateMovement({ type: 'SOLD' }).type).toBeDefined();
  });
  it('payload carries the destination only for transfers and trims the reason', () => {
    expect(
      toMovementPayload({
        type: 'TRANSFERRED',
        unitIds: ['a', 'b'],
        toWarehouseId: 'w',
        reason: ' moved ',
      }),
    ).toEqual({
      type: 'TRANSFERRED',
      unitIds: ['a', 'b'],
      toWarehouseId: 'w',
      reason: 'moved',
    });
    const damaged = toMovementPayload({
      type: 'DAMAGED',
      unitIds: ['a'],
      toWarehouseId: 'stale',
      reason: 'dropped',
    });
    expect(damaged).toEqual({ type: 'DAMAGED', unitIds: ['a'], reason: 'dropped' });
    expect(toMovementPayload({ type: 'FOUND', unitIds: ['a'], reason: '' })).toEqual({
      type: 'FOUND',
      unitIds: ['a'],
    });
  });
  it('reads per-unit problems from a 409 error', () => {
    const error = {
      status: 409,
      data: {
        error: {
          details: [
            { unitId: '1', code: 'UNIT-000001', reason: 'STATUS', message: 'Unit is LOST' },
            { junk: true },
          ],
        },
      },
    };
    expect(movementProblems(error)).toEqual([
      { unitId: '1', code: 'UNIT-000001', message: 'Unit is LOST' },
    ]);
    expect(movementProblems({ status: 500 })).toEqual([]);
    expect(movementProblems(undefined)).toEqual([]);
  });
});

describe('selection helpers', () => {
  it('toggles single ids without mutating the old set', () => {
    const a = new Set(['x']);
    const b = toggleId(a, 'y');
    expect([...b].sort()).toEqual(['x', 'y']);
    expect([...a]).toEqual(['x']);
    expect([...toggleId(b, 'x')]).toEqual(['y']);
  });
  it('selects and clears a page, and never exceeds the request limit', () => {
    const page = ['a', 'b'];
    expect([...togglePage(new Set(), page)].sort()).toEqual(['a', 'b']);
    expect(togglePage(new Set(['a', 'b', 'c']), page)).toEqual(new Set(['c']));
    const full = new Set(Array.from({ length: MAX_MOVEMENT_UNITS }, (_, i) => `id${i}`));
    expect(togglePage(full, ['extra1', 'extra2'])).toBe(full);
  });
});

describe('receipt form', () => {
  const ok = { warehouseId: 'w', variantId: 'v', quantity: '10', batchRef: '' };
  it('needs warehouse, variant and a quantity from 1 to 500', () => {
    expect(validateReceipt(ok)).toEqual({});
    expect(Object.keys(validateReceipt(emptyReceipt)).sort()).toEqual(['variantId', 'warehouseId']);
    for (const quantity of ['', '0', '501', '1.5', '-2', 'x'])
      expect(validateReceipt({ ...ok, quantity }).quantity).toBeDefined();
    expect(validateReceipt({ ...ok, quantity: '500' })).toEqual({});
  });
  it('validates the optional batch reference', () => {
    expect(validateReceipt({ ...ok, batchRef: 'PO-2026.11_A' })).toEqual({});
    for (const batchRef of ['bad ref', 'a/b', 'x'.repeat(41)])
      expect(validateReceipt({ ...ok, batchRef }).batchRef).toBeDefined();
  });
  it('payload converts the quantity and omits a blank batch reference', () => {
    expect(toReceiptPayload(ok)).toEqual({ warehouseId: 'w', variantId: 'v', quantity: 10 });
    expect(toReceiptPayload({ ...ok, batchRef: ' R1 ' })).toMatchObject({ batchRef: 'R1' });
  });
});

describe('links and history filters', () => {
  it('builds QR sheet links by batch or by selected ids', () => {
    expect(qrSheetHref({ batchRef: 'RCV-1 x' })).toBe(
      '/admin/inventory/qr-sheet?batchRef=RCV-1%20x',
    );
    expect(qrSheetHref({ ids: ['a', 'b'] })).toBe('/admin/inventory/qr-sheet?ids=a,b');
  });
  it('movement params include only set filters and turn dates into inclusive ISO bounds', () => {
    expect(buildMovementParams({ page: 2 })).toEqual({ page: 2, pageSize: 20 });
    const p = buildMovementParams({
      page: 1,
      type: 'LOST',
      warehouseId: 'w',
      batchRef: ' R1 ',
      from: '2026-11-01',
      to: '2026-11-02',
    });
    expect(p).toMatchObject({ type: 'LOST', warehouseId: 'w', batchRef: 'R1' });
    expect(new Date(p.to).getTime() - new Date(p.from).getTime()).toBe(2 * 86400000 - 1);
  });
});
