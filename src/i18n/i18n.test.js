import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import ar from './locales/ar.json';
import tr from './locales/tr.json';
import { LANGUAGES, applyLanguage } from './index';

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

const placeholders = (s) => (s.match(/{{\w+}}/g) || []).sort().join(',');
const get = (obj, path) => path.split('.').reduce((o, k) => o[k], obj);

describe('locales', () => {
  const enKeys = flatten(en).sort();

  it.each([
    ['ar', ar],
    ['tr', tr],
  ])('%s has exactly the same keys as en', (_name, locale) => {
    expect(flatten(locale).sort()).toEqual(enKeys);
  });

  it.each([
    ['ar', ar],
    ['tr', tr],
  ])('%s keeps the same {{placeholders}} as en', (_name, locale) => {
    for (const key of enKeys) {
      expect(placeholders(get(locale, key))).toBe(placeholders(get(en, key)));
    }
  });

  it('has no empty strings', () => {
    for (const locale of [en, ar, tr])
      for (const key of flatten(locale)) expect(get(locale, key).trim()).not.toBe('');
  });
});

describe('applyLanguage', () => {
  it('sets dir=rtl for Arabic and ltr for English and Turkish', () => {
    const doc = { documentElement: {} };
    applyLanguage('ar', doc);
    expect(doc.documentElement).toMatchObject({ lang: 'ar', dir: 'rtl' });
    applyLanguage('tr', doc);
    expect(doc.documentElement).toMatchObject({ lang: 'tr', dir: 'ltr' });
    applyLanguage('en', doc);
    expect(doc.documentElement).toMatchObject({ lang: 'en', dir: 'ltr' });
  });

  it('falls back to English for unknown codes', () => {
    const doc = { documentElement: {} };
    applyLanguage('xx', doc);
    expect(doc.documentElement).toMatchObject({ lang: 'en', dir: 'ltr' });
  });

  it('exposes en, ar, tr only', () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual(['en', 'ar', 'tr']);
  });
});
