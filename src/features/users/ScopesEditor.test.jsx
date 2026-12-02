import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ScopesEditor from './components/ScopesEditor';

const countries = [
  { id: 'EG', name: 'Egypt', code: 'EG' },
  { id: 'TR', name: 'Türkiye', code: 'TR' },
];
const locations = [
  { id: 'l1', name: 'Cairo 1', countryId: 'EG' },
  { id: 'l2', name: 'Istanbul 1', countryId: 'TR' },
];

function Harness({ initial = [], disabled = false }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <ScopesEditor
        value={value}
        onChange={setValue}
        countries={countries}
        locations={locations}
        disabled={disabled}
      />
      <output data-testid="state">{JSON.stringify(value)}</output>
    </>
  );
}
const state = () => JSON.parse(screen.getByTestId('state').textContent);

describe('ScopesEditor', () => {
  it('adds a scope row and picks a country', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Add scope' }));
    await userEvent.selectOptions(screen.getByLabelText('Country'), 'EG');
    expect(state()).toEqual([{ countryId: 'EG', locationId: '' }]);
  });

  it('only offers locations of the chosen country and resets the location when the country changes', async () => {
    render(<Harness initial={[{ countryId: 'EG', locationId: 'l1' }]} />);
    const location = screen.getByLabelText('Location');
    expect(Array.from(location.options).map((o) => o.textContent)).toEqual([
      'Whole country',
      'Cairo 1',
    ]);
    await userEvent.selectOptions(screen.getByLabelText('Country'), 'TR');
    expect(state()).toEqual([{ countryId: 'TR', locationId: '' }]);
    expect(Array.from(screen.getByLabelText('Location').options).map((o) => o.textContent)).toEqual(
      ['Whole country', 'Istanbul 1'],
    );
  });

  it('removes a row', async () => {
    render(<Harness initial={[{ countryId: 'EG', locationId: '' }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(state()).toEqual([]);
  });

  it('is read-only when disabled: no add or remove buttons', () => {
    render(<Harness initial={[{ countryId: 'EG', locationId: '' }]} disabled />);
    expect(screen.queryByRole('button', { name: 'Add scope' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Country')).toBeDisabled();
  });
});
