import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../test/utils';
import ContentsPanel from './ContentsPanel';

let board = null;
vi.mock('../api', () => ({
  useGetMachineBoardQuery: () => ({
    data: board,
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useUnloadSlotMutation: () => [vi.fn(async () => ({ data: {} })), { isLoading: false }],
}));
vi.mock('../../warehouses/hooks', () => ({
  useWarehouseOptions: () => ({ options: [{ value: 'w1', label: 'Cairo (W1)' }] }),
}));

const slot = (id, code, over = {}) => ({
  id,
  code,
  publicCode: `P${code}`,
  status: 'AVAILABLE',
  rowIndex: null,
  colIndex: null,
  state: 'EMPTY',
  unit: null,
  assignedAt: null,
  verificationLevel: null,
  ...over,
});

beforeEach(() => {
  board = {
    machine: { id: 'm1', code: 'EG-100' },
    slots: [
      slot('s1', 'BOX-01', {
        rowIndex: 0,
        colIndex: 0,
        state: 'OCCUPIED',
        unit: { id: 'u1', code: 'UNIT-000007', productName: 'Black tee' },
        assignedAt: '2026-11-20T10:00:00Z',
        verificationLevel: 'DECLARED',
      }),
      slot('s2', 'BOX-02', { rowIndex: 0, colIndex: 1 }),
      slot('s3', 'BOX-03', { state: 'FAULTY', status: 'FAULTED' }),
    ],
  };
});

describe('ContentsPanel', () => {
  it('shows what is in each slot and a legend', () => {
    renderWithProviders(<ContentsPanel machineId="m1" canUnload={false} />);
    expect(screen.getByText('1 of 3 slots are occupied.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /BOX-01 · Occupied · UNIT-000007/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /BOX-02 · Empty/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /BOX-03 · Faulty/ })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Slot colours' })).toBeInTheDocument();
  });

  it('a reader sees the details of a slot but has no unload button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ContentsPanel machineId="m1" canUnload={false} />);
    await user.click(screen.getByRole('button', { name: /BOX-01/ }));
    const region = screen.getByRole('region', { name: 'BOX-01' });
    expect(within(region).getByText(/Black tee/)).toBeInTheDocument();
    expect(within(region).getByText('Declared by staff')).toBeInTheDocument();
    expect(within(region).queryByRole('button', { name: 'Unload slot' })).not.toBeInTheDocument();
  });

  it('a user with the right can unload an occupied slot, but not an empty one', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ContentsPanel machineId="m1" canUnload />);
    await user.click(screen.getByRole('button', { name: /BOX-02/ }));
    expect(screen.getByText('This slot is empty.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Unload slot' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /BOX-01/ }));
    await user.click(screen.getByRole('button', { name: 'Unload slot' }));
    expect(screen.getByRole('dialog', { name: 'Unload BOX-01' })).toBeInTheDocument();
  });
});
