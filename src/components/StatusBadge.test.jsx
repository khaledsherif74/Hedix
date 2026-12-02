import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatusBadge from './StatusBadge';

describe('StatusBadge', () => {
  it.each([
    ['success', 'text-ok'],
    ['warning', 'text-warn'],
    ['danger', 'text-danger'],
    ['neutral', 'text-subtle'],
  ])('%s tone uses %s', (tone, cls) => {
    render(<StatusBadge tone={tone}>Label</StatusBadge>);
    expect(screen.getByText('Label').className).toContain(cls);
  });

  it('shows a decorative status dot', () => {
    const { container } = render(<StatusBadge>Active</StatusBadge>);
    expect(container.querySelector('i[aria-hidden="true"]')).not.toBeNull();
  });

  it('never wraps its label onto two lines', () => {
    render(<StatusBadge>EGP ★</StatusBadge>);
    expect(screen.getByText('EGP ★').className).toContain('whitespace-nowrap');
  });
});
