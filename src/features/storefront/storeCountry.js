const KEY = 'hedix.country';

export function loadStoredCountry() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveStoredCountry(code) {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    /* ignore */
  }
}

export function chooseCountry(countries, stored, browserLanguage) {
  const codes = (countries || []).map((c) => c.code);
  if (codes.length === 0) return null;
  if (stored && codes.includes(stored)) return stored;
  const region = String(browserLanguage || '').split('-')[1];
  if (region && codes.includes(region.toUpperCase())) return region.toUpperCase();
  return codes[0];
}
