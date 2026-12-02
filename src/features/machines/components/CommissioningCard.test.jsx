import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../../test/utils';
import CommissioningCard from './CommissioningCard';

const slot = (id, code, deviceId) => ({
  id,
  code,
  status: 'AVAILABLE',
  actuator: deviceId ? { deviceId, outputChannel: 'OUT-1' } : null,
});
const device = (over = {}) => ({
  id: 'd1',
  code: 'CTRL-1',
  isActive: true,
  hasSecret: true,
  ...over,
});

describe('CommissioningCard', () => {
  it('blocks commissioning and names the unmapped slots', () => {
    renderWithProviders(
      <CommissioningCard
        canCommission
        machine={{
          id: 'm1',
          devices: [device()],
          slots: [slot('s1', 'BOX-01', 'd1'), slot('s2', 'BOX-02')],
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Commission machine' })).toBeDisabled();
    expect(screen.getByText('BOX-02')).toBeInTheDocument();
    expect(screen.getByText('Not ready yet.')).toBeInTheDocument();
  });

  it('allows commissioning a complete machine', () => {
    renderWithProviders(
      <CommissioningCard
        canCommission
        machine={{ id: 'm1', devices: [device()], slots: [slot('s1', 'BOX-01', 'd1')] }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Commission machine' })).toBeEnabled();
    expect(screen.getByText('Ready to commission.')).toBeInTheDocument();
  });

  it('shows no button without the commission right', () => {
    renderWithProviders(
      <CommissioningCard
        canCommission={false}
        machine={{ id: 'm1', devices: [device()], slots: [slot('s1', 'BOX-01', 'd1')] }}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Commission machine' })).not.toBeInTheDocument();
    expect(screen.getByText(/commission right/i)).toBeInTheDocument();
  });

  it('marks the optional secret step as open while a device has no secret', () => {
    renderWithProviders(
      <CommissioningCard
        canCommission
        machine={{
          id: 'm1',
          devices: [device({ hasSecret: false })],
          slots: [slot('s1', 'BOX-01', 'd1')],
        }}
      />,
    );
    expect(screen.getByText(/issue a secret for each controller/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Commission machine' })).toBeEnabled();
  });
});
