import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReasonDialog from './ReasonDialog';

const base = { title: 'Retire EG-100', confirmLabel: 'Retire', onCancel: () => {} };

describe('ReasonDialog', () => {
  it('will not confirm without a reason', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<ReasonDialog {...base} onConfirm={onConfirm} />);
    await user.click(screen.getByRole('button', { name: 'Retire' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a reason')).toBeInTheDocument();
  });

  it('confirms with the trimmed reason', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<ReasonDialog {...base} onConfirm={onConfirm} />);
    await user.type(screen.getByRole('textbox'), '  sold  ');
    await user.click(screen.getByRole('button', { name: 'Retire' }));
    expect(onConfirm).toHaveBeenCalledWith('sold');
  });

  it('skips the reason when none is needed, and lists server problems', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ReasonDialog
        {...base}
        needsReason={false}
        problems={[{ code: 'SLOT_UNMAPPED', slotCode: 'BOX-02' }, 'Plain text problem']}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Slot BOX-02 has no output')).toBeInTheDocument();
    expect(screen.getByText('Plain text problem')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retire' }));
    expect(onConfirm).toHaveBeenCalledWith('');
  });

  it('cancels on Escape', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ReasonDialog {...base} onConfirm={() => {}} onCancel={onCancel} />);
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});
