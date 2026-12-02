import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SecretDialog from './SecretDialog';

const props = {
  deviceId: '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b',
  deviceCode: 'CTRL-1',
  secret: 'hds_' + 'A'.repeat(43),
};

describe('SecretDialog', () => {
  it('shows the device id and the secret once, with a warning', () => {
    render(<SecretDialog {...props} onClose={() => {}} />);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByDisplayValue(props.secret)).toHaveAttribute('readonly');
    expect(screen.getByDisplayValue(props.deviceId)).toBeInTheDocument();
    expect(screen.getByText(/shown once/i)).toBeInTheDocument();
  });

  it('copies a value to the clipboard', async () => {
    const user = userEvent.setup();
    render(<SecretDialog {...props} onClose={() => {}} />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await user.click(screen.getByRole('button', { name: /copy: secret/i }));
    expect(writeText).toHaveBeenCalledWith(props.secret);
  });

  it('closes only through the button, so the secret is not dismissed by accident', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<SecretDialog {...props} onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /i have copied it/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
