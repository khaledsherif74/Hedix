import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authedState, renderWithProviders } from '../../../test/utils';
import { useListTemplatesQuery, usePreviewTemplateMutation, useSaveTemplateMutation } from '../api';
import NotificationsPage from './NotificationsPage';

vi.mock('../api', () => ({
  useListTemplatesQuery: vi.fn(),
  usePreviewTemplateMutation: vi.fn(),
  useSaveTemplateMutation: vi.fn(),
}));

const template = (key, fields, defaults, overrides = {}) => ({
  key,
  fields,
  locales: ['en', 'ar', 'tr'].map((locale) => ({
    locale,
    defaults,
    overrides: locale === 'en' ? overrides : {},
    updatedAt: null,
  })),
});
const data = [
  template(
    'order_confirmation',
    [{ name: 'subject', max: 200, placeholders: ['orderCode'], required: ['orderCode'] }],
    { subject: 'Your order {{orderCode}}' },
  ),
  template(
    'wallet_code',
    [
      { name: 'subject', max: 200, placeholders: [], required: [] },
      { name: 'body', max: 1000, placeholders: ['code'], required: ['code'] },
    ],
    { subject: 'Your code', body: 'Code {{code}}' },
    { subject: 'Edited code' },
  ),
  template('wallet_credit', [{ name: 'subject', max: 200, placeholders: [], required: [] }], {
    subject: 'Credit',
  }),
];

let preview;
let save;
beforeEach(() => {
  useListTemplatesQuery.mockReturnValue({ data, isLoading: false, error: null, refetch: vi.fn() });
  preview = vi.fn();
  usePreviewTemplateMutation.mockReturnValue([
    preview,
    { data: { subject: 'Your order ORD-10001', html: '<p>hi</p>' }, error: null },
  ]);
  save = vi.fn(() => Promise.resolve({ data: {} }));
  useSaveTemplateMutation.mockReturnValue([save, { isLoading: false }]);
});

describe('NotificationsPage', () => {
  it('shows the wording with overrides, a sandboxed preview and placeholder hints', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NotificationsPage />, {
      preloadedState: authedState(['settings:read', 'settings:write']),
    });
    expect(screen.getByLabelText('Subject')).toHaveValue('Your order {{orderCode}}');
    expect(screen.getByText('Can use: {{orderCode}}')).toBeInTheDocument();
    expect(screen.getByTitle('Preview')).toHaveAttribute('sandbox', '');
    await user.click(screen.getByRole('tab', { name: 'Credit code' }));
    expect(screen.getByRole('tab', { name: 'English •' })).toBeInTheDocument();
    expect(screen.getByLabelText('Subject')).toHaveValue('Edited code');
    expect(screen.getByLabelText('Message')).toHaveValue('Code {{code}}');
  });

  it('saves the fields, and Reset saves the defaults', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NotificationsPage />, {
      preloadedState: authedState(['settings:read', 'settings:write']),
    });
    const subject = screen.getByLabelText('Subject');
    fireEvent.change(subject, { target: { value: 'Order {{orderCode}} ready' } });
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(save).toHaveBeenCalledWith({
      key: 'order_confirmation',
      locale: 'en',
      fields: { subject: 'Order {{orderCode}} ready' },
    });
    await user.click(screen.getByRole('button', { name: 'Reset to default' }));
    expect(save).toHaveBeenLastCalledWith({
      key: 'order_confirmation',
      locale: 'en',
      fields: { subject: 'Your order {{orderCode}}' },
    });
  });

  it('is read-only without settings:write', () => {
    renderWithProviders(<NotificationsPage />, { preloadedState: authedState(['settings:read']) });
    expect(screen.getByLabelText('Subject')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });
});
