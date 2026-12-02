import { describe, expect, it } from 'vitest';
import {
  buildMachineUpdate,
  buildSlotUpdate,
  machineToValues,
  toMachinePayload,
  toSensorPayload,
  toSlotRequest,
  validateDeviceCode,
  validateMachine,
  validateReason,
  validateSensor,
  validateSlotRequest,
} from './machineForm';

const ok = { code: 'eg-123', name: 'Mall machine', locationId: 'l1', notes: '' };

describe('validateMachine', () => {
  it('accepts a good new machine and normalises the code', () => {
    expect(validateMachine(ok, { isNew: true, countryCode: 'EG' })).toEqual({});
    expect(toMachinePayload(ok, { isNew: true })).toEqual({
      code: 'EG-123',
      name: 'Mall machine',
      locationId: 'l1',
      notes: null,
    });
  });
  it('checks format and the country prefix', () => {
    expect(validateMachine({ ...ok, code: 'E-1' }, { isNew: true, countryCode: 'EG' }).code).toBe(
      'machines.errors.codeFormat',
    );
    expect(
      validateMachine({ ...ok, code: 'TR-123' }, { isNew: true, countryCode: 'EG' }).code,
    ).toBe('machines.errors.codePrefix');
  });
  it('needs a name and a location; the code is not checked on edit', () => {
    expect(validateMachine({ ...ok, name: ' ', locationId: '' }, { isNew: false })).toEqual({
      name: 'machines.errors.nameRequired',
      locationId: 'machines.errors.locationRequired',
    });
  });
});

describe('buildMachineUpdate', () => {
  const machine = { code: 'EG-123', name: 'A', notes: null, location: { id: 'l1' } };
  it('sends nothing when nothing changed', () => {
    expect(buildMachineUpdate(machine, machineToValues(machine))).toEqual({});
  });
  it('sends only the changed fields', () => {
    const values = { ...machineToValues(machine), name: 'B', notes: 'n' };
    expect(buildMachineUpdate(machine, values)).toEqual({ name: 'B', notes: 'n' });
    expect(buildMachineUpdate(machine, { ...machineToValues(machine), locationId: 'l2' })).toEqual({
      locationId: 'l2',
    });
  });
});

describe('children', () => {
  it('validates device codes', () => {
    expect(validateDeviceCode('ctrl-1')).toBeNull();
    expect(validateDeviceCode('bad code')).toBe('machines.errors.deviceCode');
    expect(validateDeviceCode('')).toBe('machines.errors.deviceCode');
  });
  it('validates slot requests', () => {
    expect(validateSlotRequest({ count: '12', columns: '4' })).toEqual({});
    expect(validateSlotRequest({ count: '12', columns: '' })).toEqual({});
    expect(validateSlotRequest({ count: '0', columns: '' }).count).toBe(
      'machines.errors.countRange',
    );
    expect(validateSlotRequest({ count: '201', columns: '' }).count).toBe(
      'machines.errors.countRange',
    );
    expect(validateSlotRequest({ count: '5', columns: '51' }).columns).toBe(
      'machines.errors.columnsRange',
    );
    expect(toSlotRequest({ count: '12', columns: '4' })).toEqual({ count: 12, columns: 4 });
    expect(toSlotRequest({ count: '3', columns: '' })).toEqual({ count: 3 });
  });
  it('validates sensors and builds the payload', () => {
    const v = { deviceId: 'd1', slotId: '', kind: 'chute', channel: 'in-1' };
    expect(validateSensor(v)).toEqual({});
    expect(toSensorPayload(v)).toEqual({
      deviceId: 'd1',
      slotId: null,
      kind: 'CHUTE',
      channel: 'IN-1',
    });
    expect(validateSensor({ deviceId: '', kind: '1', channel: '' })).toEqual({
      deviceId: 'machines.errors.deviceRequired',
      kind: 'machines.errors.kindFormat',
      channel: 'machines.errors.channelFormat',
    });
  });
  it('requires a reason text', () => {
    expect(validateReason('  ')).toBe('machines.errors.reasonRequired');
    expect(validateReason('worn')).toBeNull();
  });
});

describe('buildSlotUpdate', () => {
  const slot = { status: 'AVAILABLE', rowIndex: 0, colIndex: 1 };
  const same = { status: 'AVAILABLE', reason: '', rowIndex: '0', colIndex: '1' };

  it('sends nothing for an untouched slot', () => {
    expect(buildSlotUpdate(slot, same, { canMove: true })).toEqual({ body: {}, errors: {} });
  });
  it('needs a reason for FAULTED and DISABLED but not for AVAILABLE', () => {
    expect(
      buildSlotUpdate(slot, { ...same, status: 'FAULTED' }, { canMove: true }).errors.reason,
    ).toBe('machines.errors.reasonRequired');
    expect(
      buildSlotUpdate(slot, { ...same, status: 'DISABLED', reason: ' jam ' }, { canMove: true })
        .body,
    ).toEqual({
      status: 'DISABLED',
      reason: 'jam',
    });
    expect(
      buildSlotUpdate(
        { ...slot, status: 'FAULTED' },
        { ...same, status: 'AVAILABLE' },
        { canMove: true },
      ).body,
    ).toEqual({
      status: 'AVAILABLE',
    });
  });
  it('moves with row and column together, or clears both', () => {
    expect(
      buildSlotUpdate(slot, { ...same, rowIndex: '2', colIndex: '3' }, { canMove: true }).body,
    ).toEqual({
      rowIndex: 2,
      colIndex: 3,
    });
    expect(
      buildSlotUpdate(slot, { ...same, rowIndex: '', colIndex: '' }, { canMove: true }).body,
    ).toEqual({
      rowIndex: null,
      colIndex: null,
    });
    expect(
      buildSlotUpdate(slot, { ...same, rowIndex: '2', colIndex: '' }, { canMove: true }).errors
        .position,
    ).toBe('machines.errors.positionPair');
    expect(
      buildSlotUpdate(slot, { ...same, rowIndex: '1000', colIndex: '0' }, { canMove: true }).errors
        .position,
    ).toBe('machines.errors.positionRange');
  });
  it('ignores the grid when the machine structure is locked', () => {
    expect(
      buildSlotUpdate(slot, { ...same, rowIndex: '5', colIndex: '5' }, { canMove: false }),
    ).toEqual({
      body: {},
      errors: {},
    });
  });
});
