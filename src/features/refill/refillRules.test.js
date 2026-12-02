import { describe, expect, it } from 'vitest';
import {
  REJECTION_REASONS,
  boardCounts,
  canUnloadSlot,
  isMismatch,
  reasonRows,
  scanTone,
  validateUnload,
} from './refillRules';

describe('refill display rules', () => {
  it('counts slots per state', () => {
    const slots = [
      { state: 'EMPTY' },
      { state: 'EMPTY' },
      { state: 'OCCUPIED' },
      { state: 'FAULTY' },
      { state: 'WEIRD' },
    ];
    expect(boardCounts(slots)).toEqual({
      EMPTY: 2,
      OCCUPIED: 1,
      TARGETED: 0,
      FAULTY: 1,
      DISABLED: 0,
    });
    expect(boardCounts(undefined).EMPTY).toBe(0);
  });

  it('only an occupied slot with a unit can be unloaded', () => {
    expect(canUnloadSlot({ state: 'OCCUPIED', unit: { id: 'u' } })).toBe(true);
    expect(canUnloadSlot({ state: 'OCCUPIED', unit: null })).toBe(false);
    expect(canUnloadSlot({ state: 'EMPTY', unit: null })).toBe(false);
    expect(canUnloadSlot({ state: 'FAULTY', unit: { id: 'u' } })).toBe(false);
  });

  it('flags the refusals that mean a wrong slot or unit', () => {
    expect(isMismatch({ result: 'REJECTED', reasonCode: 'SLOT_WRONG' })).toBe(true);
    expect(isMismatch({ result: 'REJECTED', reasonCode: 'SLOT_OCCUPIED' })).toBe(true);
    expect(isMismatch({ result: 'REJECTED', reasonCode: 'UNIT_UNKNOWN' })).toBe(false);
    expect(isMismatch({ result: 'ACCEPTED', reasonCode: null })).toBe(false);
    expect(scanTone({ result: 'REJECTED' })).toBe('danger');
    expect(scanTone({ result: 'ACCEPTED' })).toBe('success');
  });

  it('lists rejection reasons most frequent first, ties by name', () => {
    expect(reasonRows({ SLOT_OCCUPIED: 1, SLOT_WRONG: 3, ITEM_STATE: 1 })).toEqual([
      { reason: 'SLOT_WRONG', count: 3 },
      { reason: 'ITEM_STATE', count: 1 },
      { reason: 'SLOT_OCCUPIED', count: 1 },
    ]);
    expect(reasonRows(undefined)).toEqual([]);
  });

  it('knows every reason the server can send', () => {
    expect(REJECTION_REASONS).toHaveLength(16);
    expect(new Set(REJECTION_REASONS).size).toBe(16);
  });

  it('an unload needs a warehouse and a reason', () => {
    expect(validateUnload({ warehouseId: 'w', reason: 'jam' })).toEqual({});
    expect(validateUnload({ warehouseId: '', reason: ' ' })).toEqual({
      warehouseId: 'refill.unload.errors.warehouseRequired',
      reason: 'machines.errors.reasonRequired',
    });
  });
});
