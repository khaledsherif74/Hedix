import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Topbar from './Topbar';
import { authedState, renderWithProviders } from '../test/utils';

describe('Topbar on small screens', () => {
  it('hides the wordmark below the sm breakpoint so the bar fits with Arabic', () => {
    renderWithProviders(<Topbar onMenu={() => {}} />, {
      preloadedState: authedState(['countries:read']),
      route: '/admin/countries',
    });
    expect(screen.getByText('Hedix').className).toContain('hidden');
    expect(screen.getByText('Hedix').className).toContain('sm:inline');
  });
});
