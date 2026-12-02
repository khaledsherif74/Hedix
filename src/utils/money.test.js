import { describe, expect, it } from 'vitest';
import { formatMinor, formatPrice, toMinor } from './money';

describe('toMinor', () => {
  it('converts decimal text to exact minor units', () => {
    expect(toMinor('125.50', 2)).toBe('12550');
    expect(toMinor('125.5', 2)).toBe('12550');
    expect(toMinor('125', 2)).toBe('12500');
    expect(toMinor('0.05', 2)).toBe('5');
    expect(toMinor('0', 2)).toBe('0');
    expect(toMinor('007.10', 2)).toBe('710');
    expect(toMinor(' 12.3 ', 2)).toBe('1230');
    expect(toMinor('1.234', 3)).toBe('1234');
    expect(toMinor('1500', 0)).toBe('1500');
  });

  it('never loses precision beyond 2^53 (no floating point)', () => {
    expect(toMinor('90071992547409.93', 2)).toBe('9007199254740993');
  });

  it('rejects anything that is not a plain non-negative amount within the currency decimals', () => {
    for (const bad of [
      '',
      ' ',
      '-1',
      '1.234',
      '1.',
      '.5',
      '1e3',
      'abc',
      '1,50',
      '12.5.1',
      '1 000',
      '1.5',
    ]) {
      expect(toMinor(bad, bad === '1.5' ? 0 : 2)).toBeNull();
    }
    expect(toMinor('1.5', 0)).toBeNull();
    expect(toMinor('1.2345', 3)).toBeNull();
  });

  it('rejects amounts that do not fit the 18-digit limit', () => {
    expect(toMinor('9999999999999999.99', 2)).toBeNull();
    expect(toMinor('999999999999999.99', 2)).toBe('99999999999999999');
  });
});

describe('formatMinor', () => {
  it('formats exactly, padding small values', () => {
    expect(formatMinor('12550', 2)).toBe('125.50');
    expect(formatMinor('5', 2)).toBe('0.05');
    expect(formatMinor('0', 2)).toBe('0.00');
    expect(formatMinor(1500, 0)).toBe('1500');
    expect(formatMinor(1234n, 3)).toBe('1.234');
    expect(formatMinor('9007199254740993', 2)).toBe('90071992547409.93');
  });
  it('round-trips with toMinor', () => {
    for (const text of ['0.00', '0.01', '99.99', '12345.60'])
      expect(formatMinor(toMinor(text, 2), 2)).toBe(text);
  });
});

describe('formatPrice', () => {
  it('groups thousands, keeps decimals and puts the currency first', () => {
    expect(formatPrice('125000', 2, 'EGP')).toBe('EGP 1,250.00');
    expect(formatPrice('5', 2, 'TRY')).toBe('TRY 0.05');
    expect(formatPrice('41300000', 0, 'LBP')).toBe('LBP 41,300,000');
    expect(formatPrice(12345678900n, 2, 'EGP')).toBe('EGP 123,456,789.00');
  });
});
