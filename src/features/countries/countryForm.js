const CODE2 = /^[A-Za-z]{2}$/;
const CODE3 = /^[A-Za-z]{3}$/;

export const emptyCurrency = (isDefault = false) => ({
  currencyCode: '',
  minorUnitExponent: 2,
  isDefault,
});

export const currenciesFromCountry = (country) =>
  (country.currencies || []).map((c) => ({
    currencyCode: c.currencyCode,
    minorUnitExponent: c.minorUnitExponent,
    isDefault: c.isDefault,
  }));

export function validateCountry(values, { isNew }) {
  const errors = {};
  if (isNew && !CODE2.test(values.code.trim())) errors.code = 'countries.errors.codeFormat';
  if (!values.name.trim()) errors.name = 'countries.errors.nameRequired';
  return errors;
}

export function validateCurrencies(list, { requireOne = false } = {}) {
  const errors = {};
  const seen = new Set();
  list.forEach((c, i) => {
    const code = c.currencyCode.trim().toUpperCase();
    if (!CODE3.test(code))
      errors[`currencies.${i}.currencyCode`] = 'countries.errors.currencyCodeFormat';
    else if (seen.has(code))
      errors[`currencies.${i}.currencyCode`] = 'countries.errors.duplicateCurrency';
    else seen.add(code);

    const exp = Number(c.minorUnitExponent);
    if (c.minorUnitExponent === '' || !Number.isInteger(exp) || exp < 0 || exp > 4) {
      errors[`currencies.${i}.minorUnitExponent`] = 'countries.errors.exponentRange';
    }
  });
  const needsDefault = list.length > 0 || requireOne;
  if (needsDefault && list.filter((c) => c.isDefault).length !== 1) {
    errors.currencies = 'countries.errors.oneDefault';
  }
  return errors;
}

export const toCurrencyPayload = (list) =>
  list.map((c) => ({
    currencyCode: c.currencyCode.trim().toUpperCase(),
    minorUnitExponent: Number(c.minorUnitExponent),
    isDefault: Boolean(c.isDefault),
  }));
