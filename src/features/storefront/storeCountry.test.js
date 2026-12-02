import { beforeEach, describe, expect, it } from 'vitest';
import { chooseCountry, loadStoredCountry, saveStoredCountry } from './storeCountry';

const countries = [{ code: 'EG' }, { code: 'TR' }, { code: 'LB' }];

describe('chooseCountry', () => {
  it('keeps a remembered country that is still offered', () => {
    expect(chooseCountry(countries, 'TR', 'ar-EG')).toBe('TR');
  });
  it('ignores a remembered country that is gone', () => {
    expect(chooseCountry(countries, 'FR', 'en')).toBe('EG');
  });
  it('uses the region of the browser language', () => {
    expect(chooseCountry(countries, null, 'tr-TR')).toBe('TR');
    expect(chooseCountry(countries, null, 'ar-lb')).toBe('LB');
  });
  it('falls back to the first country, and to null when there are none', () => {
    expect(chooseCountry(countries, null, 'en-US')).toBe('EG');
    expect(chooseCountry([], 'EG', 'en')).toBeNull();
    expect(chooseCountry(undefined, null, '')).toBeNull();
  });
});

describe('stored country', () => {
  beforeEach(() => localStorage.clear());
  it('round-trips through localStorage', () => {
    expect(loadStoredCountry()).toBeNull();
    saveStoredCountry('LB');
    expect(loadStoredCountry()).toBe('LB');
  });
});
