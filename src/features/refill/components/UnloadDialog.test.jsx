import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../test/utils';
import UnloadDialog from './UnloadDialog';

const unload = vi.fn();
vi.mock('../api', () => ({
  useUnloadSlotMutation: () => [unload, { isLoading: false }],
}));
vi.mock('../../warehouses/hooks', () => ({
  useWarehouseOptions: () => ({
    options: [
      { value: 'w1', label: 'Cairo (W1)' },
      { value: 'w2', label: 'Giza (W2)' },
    ],
  }),
}));

const slot = { id: 's1', code: 'BOX-01', unit: { code: 'UNIT-000007', productName: 'Black tee' } };

describe('UnloadDialog', () => {
  beforeEach(() => {
    unload.mockReset();
    unload.mockResolvedValue({ data: { slotId: 's1' } });
  });

  it('names the unit and the slot', () => {
    renderWithProviders(<UnloadDialog machineId="m1" slot={slot} onClose={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Unload BOX-01' })).toBeInTheDocument();
    expect(screen.getByText(/UNIT-000007 Black tee/)).toBeInTheDocument();
  });

  it('will not send without a warehouse and a reason', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UnloadDialog machineId="m1" slot={slot} onClose={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Unload' }));
    expect(unload).not.toHaveBeenCalled();
    expect(screen.getByText('Choose a warehouse')).toBeInTheDocument();
    expect(screen.getByText('Enter a reason')).toBeInTheDocument();
  });

  it('sends the chosen warehouse and the trimmed reason, then closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithProviders(<UnloadDialog machineId="m1" slot={slot} onClose={onClose} />);
    await user.selectOptions(screen.getByLabelText(/Return to warehouse/), 'w2');
    await user.type(screen.getByLabelText(/Reason/), '  product jammed ');
    await user.click(screen.getByRole('button', { name: 'Unload' }));
    expect(unload).toHaveBeenCalledWith({
      machineId: 'm1',
      slotId: 's1',
      warehouseId: 'w2',
      reason: 'product jammed',
    });
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('stays open when the server refuses', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    unload.mockResolvedValue({
      error: { status: 409, data: { error: { code: 'CONFLICT', message: 'This slot is empty' } } },
    });
    renderWithProviders(<UnloadDialog machineId="m1" slot={slot} onClose={onClose} />);
    await user.selectOptions(screen.getByLabelText(/Return to warehouse/), 'w1');
    await user.type(screen.getByLabelText(/Reason/), 'x');
    await user.click(screen.getByRole('button', { name: 'Unload' }));
    expect(unload).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithProviders(<UnloadDialog machineId="m1" slot={slot} onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
