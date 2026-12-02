import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OutcomeBanner from './OutcomeBanner';

describe('OutcomeBanner', () => {
  it('shows nothing without an outcome', () => {
    const { container } = render(<OutcomeBanner outcome={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('a lost connection offers to try the same thing again', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<OutcomeBanner outcome={{ kind: 'network' }} onRetry={onRetry} onDismiss={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No connection. This was not confirmed.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('a refusal is explained in words and, for slot problems, offers the next slot', async () => {
    const user = userEvent.setup();
    const onNextSlot = vi.fn();
    render(
      <OutcomeBanner
        outcome={{ kind: 'refused', reason: 'SLOT_OCCUPIED', message: 'x' }}
        onNextSlot={onNextSlot}
        onDismiss={() => {}}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('The slot is already occupied');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Use the next slot' }));
    expect(onNextSlot).toHaveBeenCalled();
  });

  it('other refusals have no next-slot button; an unknown reason falls back to the server text', () => {
    render(
      <OutcomeBanner
        outcome={{ kind: 'refused', reason: 'UNIT_UNKNOWN', message: 'Unit not found' }}
        onNextSlot={() => {}}
        onDismiss={() => {}}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unit not found');
    expect(screen.queryByRole('button', { name: 'Use the next slot' })).not.toBeInTheDocument();
  });

  it('can be dismissed', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<OutcomeBanner outcome={{ kind: 'other', message: 'boom' }} onDismiss={onDismiss} />);
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalled();
  });
});
