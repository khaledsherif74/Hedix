import { describe, expect, it } from 'vitest';
import {
  buildGrid,
  canChangeSlotStatus,
  canCommission,
  canEditStructure,
  canIssueSecret,
  commissioningProblems,
  devicesWithoutSecret,
  mappingChanged,
  mappingRowsFromMachine,
  problemMessages,
  statusNeedsReason,
  statusTargets,
  toMappingPayload,
  validateMappingRows,
} from './machineRules';

const slot = (id, code, over = {}) => ({
  id,
  code,
  status: 'AVAILABLE',
  rowIndex: null,
  colIndex: null,
  actuator: null,
  ...over,
});
const act = (deviceId, outputChannel) => ({ deviceId, outputChannel });

describe('lifecycle', () => {
  it('offers only the transitions the server allows', () => {
    expect(statusTargets('DRAFT')).toEqual(['RETIRED']);
    expect(statusTargets('ACTIVE')).toEqual(['MAINTENANCE', 'RETIRED']);
    expect(statusTargets('MAINTENANCE')).toEqual(['ACTIVE', 'RETIRED']);
    expect(statusTargets('RETIRED')).toEqual([]);
  });
  it('needs a reason for maintenance and retiring only', () => {
    expect(statusNeedsReason('MAINTENANCE')).toBe(true);
    expect(statusNeedsReason('RETIRED')).toBe(true);
    expect(statusNeedsReason('ACTIVE')).toBe(false);
  });
  it('freezes structure outside DRAFT and MAINTENANCE', () => {
    expect(['DRAFT', 'MAINTENANCE'].every(canEditStructure)).toBe(true);
    expect(canEditStructure('ACTIVE')).toBe(false);
    expect(canEditStructure('RETIRED')).toBe(false);
    expect(canCommission('DRAFT')).toBe(true);
    expect(canCommission('ACTIVE')).toBe(false);
    expect(canChangeSlotStatus('ACTIVE')).toBe(true);
    expect(canChangeSlotStatus('RETIRED')).toBe(false);
    expect(canIssueSecret('ACTIVE')).toBe(true);
    expect(canIssueSecret('RETIRED')).toBe(false);
  });
});

describe('commissioningProblems', () => {
  const dev = (id, isActive = true, hasSecret = true) => ({ id, isActive, hasSecret });

  it('lists everything wrong with an empty machine', () => {
    expect(commissioningProblems({ devices: [], slots: [] }).map((p) => p.code)).toEqual([
      'NO_ACTIVE_DEVICE',
      'NO_SLOTS',
    ]);
  });
  it('flags unmapped slots and slots on an inactive device, and skips disabled slots', () => {
    const machine = {
      devices: [dev('d1'), dev('d2', false)],
      slots: [
        slot('s1', 'BOX-01', { actuator: act('d1', 'OUT-1') }),
        slot('s2', 'BOX-02'),
        slot('s3', 'BOX-03', { actuator: act('d2', 'OUT-1') }),
        slot('s4', 'BOX-04', { status: 'DISABLED' }),
      ],
    };
    expect(commissioningProblems(machine)).toEqual([
      { code: 'SLOT_UNMAPPED', slotCode: 'BOX-02', slotId: 's2' },
      { code: 'ACTUATOR_DEVICE_INACTIVE', slotCode: 'BOX-03', slotId: 's3' },
    ]);
  });
  it('is empty for a complete machine', () => {
    const machine = {
      devices: [dev('d1')],
      slots: [slot('s1', 'BOX-01', { actuator: act('d1', 'OUT-1') })],
    };
    expect(commissioningProblems(machine)).toEqual([]);
  });
  it('reports active devices that have no secret yet', () => {
    const list = devicesWithoutSecret({
      devices: [dev('a', true, false), dev('b'), dev('c', false, false)],
    });
    expect(list.map((d) => d.id)).toEqual(['a']);
  });
});

describe('buildGrid', () => {
  it('places slots by row and column and lists the rest apart', () => {
    const a = slot('a', 'BOX-01', { rowIndex: 0, colIndex: 0 });
    const b = slot('b', 'BOX-02', { rowIndex: 1, colIndex: 2 });
    const c = slot('c', 'BOX-03');
    const grid = buildGrid([a, b, c]);
    expect([grid.rows, grid.cols]).toEqual([2, 3]);
    expect(grid.cells[0][0]).toBe(a);
    expect(grid.cells[1][2]).toBe(b);
    expect(grid.cells[0][1]).toBeNull();
    expect(grid.unplaced).toEqual([c]);
  });
  it('handles no placed slots', () => {
    expect(buildGrid([slot('a', 'BOX-01')])).toMatchObject({ rows: 0, cols: 0 });
  });
});

describe('mapping rows', () => {
  const machine = {
    slots: [slot('s1', 'BOX-01', { actuator: act('d1', 'OUT-1') }), slot('s2', 'BOX-02')],
  };
  it('starts from the current actuators', () => {
    expect(mappingRowsFromMachine(machine)).toMatchObject([
      { slotId: 's1', deviceId: 'd1', outputChannel: 'OUT-1' },
      { slotId: 's2', deviceId: '', outputChannel: '' },
    ]);
  });
  it('sends only complete rows, with upper-case outputs', () => {
    const rows = [
      { slotId: 's1', deviceId: 'd1', outputChannel: ' out-1 ' },
      { slotId: 's2', deviceId: '', outputChannel: '' },
      { slotId: 's3', deviceId: 'd1', outputChannel: '' },
    ];
    expect(toMappingPayload(rows)).toEqual([
      { slotId: 's1', deviceId: 'd1', outputChannel: 'OUT-1' },
    ]);
  });
  it('flags half-filled rows, bad formats and a reused output', () => {
    const errors = validateMappingRows([
      { slotId: 'a', deviceId: 'd1', outputChannel: '' },
      { slotId: 'b', deviceId: '', outputChannel: 'OUT-2' },
      { slotId: 'c', deviceId: 'd1', outputChannel: 'bad channel' },
      { slotId: 'd', deviceId: 'd1', outputChannel: 'out-5' },
      { slotId: 'e', deviceId: 'd1', outputChannel: 'OUT-5' },
      { slotId: 'f', deviceId: 'd2', outputChannel: 'OUT-5' },
      { slotId: 'g', deviceId: '', outputChannel: '' },
    ]);
    expect(errors).toEqual({
      a: 'machines.errors.channelRequired',
      b: 'machines.errors.deviceRequired',
      c: 'machines.errors.channelFormat',
      d: 'machines.errors.duplicateOutput',
      e: 'machines.errors.duplicateOutput',
    });
  });
  it('detects whether the editor differs from the machine', () => {
    const same = mappingRowsFromMachine(machine);
    expect(mappingChanged(same, machine)).toBe(false);
    expect(mappingChanged([{ ...same[0], outputChannel: 'out-1' }, same[1]], machine)).toBe(false);
    expect(mappingChanged([{ ...same[0], outputChannel: 'OUT-9' }, same[1]], machine)).toBe(true);
    expect(
      mappingChanged([same[0], { ...same[1], deviceId: 'd1', outputChannel: 'OUT-2' }], machine),
    ).toBe(true);
    expect(
      mappingChanged([{ ...same[0], deviceId: '', outputChannel: '' }, same[1]], machine),
    ).toBe(true);
  });
});

describe('problemMessages', () => {
  it('reads validation details and commissioning problems', () => {
    expect(problemMessages({ details: [{ message: 'a' }, { message: 'b' }] })).toEqual(['a', 'b']);
    const problems = [{ code: 'NO_SLOTS', message: 'x' }];
    expect(problemMessages({ details: { problems } })).toEqual(problems);
    const unmapped = [{ code: 'SLOT_UNMAPPED', slotId: 's1' }];
    expect(
      problemMessages(
        { details: { problems: unmapped } },
        { slots: [{ id: 's1', code: 'BOX-01' }] },
      ),
    ).toEqual([{ code: 'SLOT_UNMAPPED', slotId: 's1', slotCode: 'BOX-01' }]);
    expect(problemMessages({})).toEqual([]);
    expect(problemMessages(null)).toEqual([]);
  });
});
