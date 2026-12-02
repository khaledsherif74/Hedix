import { describe, expect, it } from 'vitest';
import { initials } from './format';

describe('initials', () => {
  it.each([
    ['Karim Nabil', 'KN'],
    ['  mona   fathy  ', 'MF'],
    ['Cher', 'C'],
    ['Ali Veli Yılmaz', 'AY'],
    ['', '?'],
    [null, '?'],
  ])('%j gives %s', (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
