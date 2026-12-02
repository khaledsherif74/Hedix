import { describe, expect, it } from 'vitest';
import {
  activeItem,
  cleanCode,
  emptySlotCount,
  isNetworkError,
  isRepeatRead,
  progressOf,
  refusalOf,
  stageOf,
  suggestsNextSlot,
} from './staffRules';

const item = (status, id = status) => ({ id, status });
const session = (items, status = 'OPEN', slots = []) => ({ status, items, slots });

describe('stageOf', () => {
  it('asks for a unit when nothing is open', () => {
    expect(stageOf(session([]))).toBe('SCAN_UNIT');
    expect(stageOf(session([item('PLACED'), item('CANCELLED')]))).toBe('SCAN_UNIT');
  });
  it('asks for the slot after a unit was scanned, then for the confirmation', () => {
    expect(stageOf(session([item('PENDING')]))).toBe('SCAN_SLOT');
    expect(stageOf(session([item('PLACED'), item('TARGETED')]))).toBe('CONFIRM');
  });
  it('a closed session is closed whatever its steps say', () => {
    expect(stageOf(session([item('PENDING')], 'CLOSED'))).toBe('CLOSED');
  });
  it('works on the oldest open step first', () => {
    const s = session([item('PLACED', 'a'), item('PENDING', 'b'), item('TARGETED', 'c')]);
    expect(activeItem(s).id).toBe('b');
    expect(activeItem(session([]))).toBeNull();
  });
  it('counts empty slots', () => {
    expect(
      emptySlotCount(
        session([], 'OPEN', [{ state: 'EMPTY' }, { state: 'OCCUPIED' }, { state: 'EMPTY' }]),
      ),
    ).toBe(2);
  });
});

describe('refusalOf', () => {
  it('a missing answer is a network problem, safe to retry', () => {
    expect(refusalOf({ status: 'FETCH_ERROR' })).toEqual({ kind: 'network' });
    expect(refusalOf({ status: 'TIMEOUT_ERROR' })).toEqual({ kind: 'network' });
    expect(isNetworkError({ status: 409 })).toBe(false);
    expect(isNetworkError(undefined)).toBe(false);
  });
  it('reads the reason code of a refusal', () => {
    const error = {
      status: 409,
      data: {
        error: { message: 'That slot is already occupied', details: { reason: 'SLOT_OCCUPIED' } },
      },
    };
    expect(refusalOf(error)).toEqual({
      kind: 'refused',
      reason: 'SLOT_OCCUPIED',
      message: 'That slot is already occupied',
    });
  });
  it('everything else is "other"', () => {
    expect(refusalOf({ status: 500, data: { error: { message: 'boom' } } })).toEqual({
      kind: 'other',
      message: 'boom',
    });
    expect(refusalOf({ status: 500 })).toEqual({ kind: 'other', message: '' });
  });
  it('suggests another slot after a slot problem only', () => {
    for (const r of ['SLOT_WRONG', 'SLOT_OCCUPIED', 'SLOT_NOT_AVAILABLE', 'SLOT_TAKEN_BY_OTHER']) {
      expect(suggestsNextSlot(r)).toBe(true);
    }
    expect(suggestsNextSlot('UNIT_UNKNOWN')).toBe(false);
  });
});

describe('scanner helpers', () => {
  it('ignores the same code read again within the window', () => {
    const last = { text: 'HEDIX:U:ABC', at: 1000 };
    expect(isRepeatRead(last, 'HEDIX:U:ABC', 1500)).toBe(true);
    expect(isRepeatRead(last, 'HEDIX:U:ABC', 2600)).toBe(false);
    expect(isRepeatRead(last, 'HEDIX:S:XYZ', 1100)).toBe(false);
    expect(isRepeatRead(null, 'x', 1)).toBe(false);
  });
  it('trims typed codes', () => {
    expect(cleanCode('  HEDIX:U:ABC \n')).toBe('HEDIX:U:ABC');
    expect(cleanCode(undefined)).toBe('');
  });
});

describe('progressOf', () => {
  const session = (placed, states) => ({
    summary: { placed },
    slots: states.map((state) => ({ state })),
  });

  it('is placed over placed plus still-empty slots', () => {
    expect(progressOf(session(1, ['OCCUPIED', 'EMPTY', 'EMPTY']))).toEqual({
      placed: 1,
      total: 3,
      percent: 33,
    });
  });

  it('is 0 when nothing can be loaded and 100 when nothing is left empty', () => {
    expect(progressOf(session(0, ['OCCUPIED', 'FAULTY'])).percent).toBe(0);
    expect(progressOf(session(4, ['OCCUPIED'])).percent).toBe(100);
  });
});
