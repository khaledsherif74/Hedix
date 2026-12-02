import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CodeEntry from './CodeEntry';

vi.mock('./QrScanner', () => ({
  default: ({ onScan, onClose }) => (
    <div>
      <button onClick={() => onScan('HEDIX:S:SCANNED')}>fake read</button>
      <button onClick={onClose}>fake close</button>
    </div>
  ),
}));

describe('CodeEntry', () => {
  it('sends a typed code trimmed, and clears the field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CodeEntry onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText('Or type the code'), '  unit-000123 {Enter}');
    expect(onSubmit).toHaveBeenCalledWith('unit-000123');
    expect(screen.getByLabelText('Or type the code')).toHaveValue('');
  });

  it('does not send an empty code', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CodeEntry onSubmit={onSubmit} />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    await user.type(screen.getByLabelText('Or type the code'), '   {Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('opens the camera, hands over what it read and closes it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CodeEntry onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Scan with the camera' }));
    await user.click(screen.getByRole('button', { name: 'fake read' }));
    expect(onSubmit).toHaveBeenCalledWith('HEDIX:S:SCANNED');
    expect(screen.queryByRole('button', { name: 'fake read' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scan with the camera' })).toBeInTheDocument();
  });

  it('can close the camera without scanning', async () => {
    const user = userEvent.setup();
    render(<CodeEntry onSubmit={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Scan with the camera' }));
    await user.click(screen.getByRole('button', { name: 'fake close' }));
    expect(screen.getByRole('button', { name: 'Scan with the camera' })).toBeInTheDocument();
  });

  it('is locked while disabled', () => {
    render(<CodeEntry onSubmit={() => {}} disabled />);
    expect(screen.getByRole('button', { name: 'Scan with the camera' })).toBeDisabled();
    expect(screen.getByLabelText('Or type the code')).toBeDisabled();
  });
});
