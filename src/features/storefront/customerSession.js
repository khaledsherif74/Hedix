// Phase 10e: the shopper's session token (sign-in with an emailed code), kept on this phone only.
const KEY = 'hedix.customer';

export function loadCustomerToken() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function saveCustomerToken(token) {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    // private mode: the shopper simply signs in again next time
  }
}
