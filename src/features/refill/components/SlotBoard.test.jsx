import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../test/utils';
import SlotBoard from './SlotBoard';

const slot = (id, code, over = {}) => ({
  id,
  code,
  publicCode: `P${code}`,
  status: 'AVAILABLE',
  rowIndex: null,
  colIndex: null,
  state: 'EMPTY',
  unit: null,
  ...over,
});

const slots = [
  slot('s1', 'BOX-01', {
    rowIndex: 0,
    colIndex: 0,
    state: 'OCCUPIED',
    unit: { id: 'u1', code: 'UNIT-000007', productName: 'Black tee' },
  }),
  slot('s2', 'BOX-02', { rowIndex: 0, colIndex: 1 }),
  slot('s3', 'BOX-03', { state: 'FAULTY', status: 'FAULTED' }),
];

describe('SlotBoard (Atlas cells)', () => {
  it('shows the state label of each slot in its status colour', () => {
    renderWithProviders(<SlotBoard slots={slots} />);
    const label = (code, text) =>
      screen
        .getByRole('group', { name: new RegExp(`${code} · ${text}`) })
        .querySelector('[data-state-label]');
    expect(label('BOX-01', 'Occupied').className).toContain('text-ok');
    expect(label('BOX-03', 'Faulty').className).toContain('text-danger');
    expect(label('BOX-02', 'Empty').className).toContain('text-subtle');
  });

  it('draws an empty slot with a dashed outline and an occupied one without', () => {
    renderWithProviders(<SlotBoard slots={slots} />);
    expect(screen.getByRole('group', { name: /BOX-02/ }).className).toContain('border-dashed');
    expect(screen.getByRole('group', { name: /BOX-01/ }).className).not.toContain('border-dashed');
  });

  it('shows the unit and product inside an occupied slot', () => {
    renderWithProviders(<SlotBoard slots={slots} />);
    expect(screen.getByText('UNIT-000007')).toBeInTheDocument();
    expect(screen.getByText(/Black tee/)).toBeInTheDocument();
  });

  it('makes slots selectable only when onSelect is given', async () => {
    const onSelect = vi.fn();
    const { unmount } = renderWithProviders(<SlotBoard slots={slots} />);
    expect(screen.queryByRole('button')).toBeNull();
    unmount();
    renderWithProviders(<SlotBoard slots={slots} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /BOX-02/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 's2' }));
  });

  it('lists slots that have no grid position separately', () => {
    renderWithProviders(<SlotBoard slots={slots} />);
    expect(screen.getByRole('group', { name: /BOX-03/ })).toBeInTheDocument();
  });
});
