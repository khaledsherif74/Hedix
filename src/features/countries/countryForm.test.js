import { describe, expect, it } from 'vitest';
import {
  currenciesFromCountry,
  emptyCurrency,
  toCurrencyPayload,
  validateCountry,
  validateCurrencies,
} from './countryForm';

const cur = (code, isDefault = false, exp = 2) => ({
  currencyCode: code,
  minorUnitExponent: exp,
  isDefault,
});

describe('validateCountry', () => {
  it('requires a 2-letter code only when creating, and always a name', () => {
    expect(validateCountry({ code: 'EGY', name: 'x' }, { isNew: true }).code).toBeDefined();
    expect(validateCountry({ code: 'e', name: 'x' }, { isNew: true }).code).toBeDefined();
    expect(validateCountry({ code: 'eg', name: 'x' }, { isNew: true })).toEqual({});
    expect(validateCountry({ code: '', name: 'Egypt' }, { isNew: false })).toEqual({});
    expect(validateCountry({ code: 'EG', name: '  ' }, { isNew: false }).name).toBeDefined();
  });
});

describe('validateCurrencies', () => {
  it('accepts an empty list on create but not when a currency set is required', () => {
    expect(validateCurrencies([])).toEqual({});
    expect(validateCurrencies([], { requireOne: true }).currencies).toBeDefined();
  });

  it('needs exactly one default', () => {
    expect(validateCurrencies([cur('EGP', true)])).toEqual({});
    expect(validateCurrencies([cur('EGP', false)]).currencies).toBeDefined();
    expect(validateCurrencies([cur('EGP', true), cur('USD', true)]).currencies).toBeDefined();
  });

  it('checks code format, duplicates and exponent range per row', () => {
    const errors = validateCurrencies([
      cur('EG', true),
      cur('USD'),
      cur('usd'),
      cur('TRY', false, 9),
    ]);
    expect(errors['currencies.0.currencyCode']).toBeDefined();
    expect(errors['currencies.2.currencyCode']).toMatch(/duplicateCurrency/);
    expect(errors['currencies.3.minorUnitExponent']).toBeDefined();
    expect(errors['currencies.1.currencyCode']).toBeUndefined();
  });

  it('rejects empty and fractional exponents', () => {
    expect(
      validateCurrencies([cur('EGP', true, '')])['currencies.0.minorUnitExponent'],
    ).toBeDefined();
    expect(
      validateCurrencies([cur('EGP', true, 1.5)])['currencies.0.minorUnitExponent'],
    ).toBeDefined();
  });
});

describe('payload helpers', () => {
  it('normalises codes and numbers for the API', () => {
    expect(
      toCurrencyPayload([{ currencyCode: ' egp ', minorUnitExponent: '2', isDefault: 1 }]),
    ).toEqual([{ currencyCode: 'EGP', minorUnitExponent: 2, isDefault: true }]);
  });

  it('copies only editable currency fields from an API country', () => {
    const country = {
      currencies: [
        { id: 'x', countryId: 'y', currencyCode: 'EGP', minorUnitExponent: 2, isDefault: true },
      ],
    };
    expect(currenciesFromCountry(country)).toEqual([cur('EGP', true)]);
    expect(currenciesFromCountry({})).toEqual([]);
  });

  it('first added currency becomes the default', () => {
    expect(emptyCurrency(true).isDefault).toBe(true);
    expect(emptyCurrency().isDefault).toBe(false);
  });
});
