import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tabs from './Tabs';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'slots', label: 'Slots' },
];

describe('Tabs', () => {
  it('renders an accessible tablist with the selected tab marked', () => {
    render(<Tabs tabs={TABS} value="slots" onChange={() => {}} label="Machine sections" />);
    expect(screen.getByRole('tablist', { name: 'Machine sections' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Slots' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'false');
  });

  it('links each tab to its panel by id', () => {
    render(<Tabs tabs={TABS} value="overview" onChange={() => {}} label="x" />);
    const tab = screen.getByRole('tab', { name: 'Overview' });
    expect(tab).toHaveAttribute('id', 'tab-overview');
    expect(tab).toHaveAttribute('aria-controls', 'panel-overview');
  });

  it('calls onChange with the key of the clicked tab', async () => {
    const onChange = vi.fn();
    render(<Tabs tabs={TABS} value="overview" onChange={onChange} label="x" />);
    await userEvent.click(screen.getByRole('tab', { name: 'Slots' }));
    expect(onChange).toHaveBeenCalledWith('slots');
  });

  it('shows the selected tab as a filled pill and the others quiet', () => {
    render(<Tabs tabs={TABS} value="overview" onChange={() => {}} label="x" />);
    expect(screen.getByRole('tab', { name: 'Overview' }).className).toContain('bg-ink');
    expect(screen.getByRole('tab', { name: 'Slots' }).className).not.toContain('bg-ink');
  });
});
