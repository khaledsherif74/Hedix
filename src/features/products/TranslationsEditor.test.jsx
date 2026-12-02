import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TranslationsEditor from './components/TranslationsEditor';
import { translationsToValues } from './productForm';

function Harness({ errors, disabled }) {
  const [value, setValue] = useState(
    translationsToValues({ en: { name: 'Water', description: '' } }),
  );
  return (
    <>
      <TranslationsEditor value={value} onChange={setValue} errors={errors} disabled={disabled} />
      <output data-testid="state">{JSON.stringify(value)}</output>
    </>
  );
}
const state = () => JSON.parse(screen.getByTestId('state').textContent);

describe('TranslationsEditor', () => {
  it('shows English first and edits the active language only', async () => {
    render(<Harness />);
    expect(screen.getByRole('tab', { name: /English/ })).toHaveAttribute('aria-selected', 'true');
    await userEvent.type(screen.getByLabelText(/^Name/), 's');
    expect(state().en.name).toBe('Waters');
    expect(state().ar.name).toBe('');
  });

  it('switches to Arabic with right-to-left input and keeps the other languages', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('tab', { name: /العربية/ }));
    const input = screen.getByLabelText(/^Name/);
    expect(input).toHaveAttribute('dir', 'rtl');
    expect(input).toHaveAttribute('lang', 'ar');
    await userEvent.type(input, 'ماء');
    expect(state().ar.name).toBe('ماء');
    expect(state().en.name).toBe('Water');
  });

  it('marks only English as required and flags empty optional languages', () => {
    render(<Harness />);
    expect(screen.getByRole('tab', { name: /English/ }).textContent).toContain('*');
    expect(screen.getByRole('tab', { name: /Türkçe/ }).textContent).toMatch(/optional/);
  });

  it('shows an error under the English field', () => {
    render(<Harness errors={{ en: 'Enter the English name.' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the English name.');
  });

  it('is read-only when disabled', () => {
    render(<Harness disabled />);
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();
  });
});
