const TOKEN_KEY = (code) => `hedix.order.${String(code).toUpperCase()}`;
const PAYMENT_KEY = (providerRef) => `hedix.payment.${providerRef}`;

const read = (key) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* private mode: the page still works for this visit through the email link */
  }
};

export const saveOrderToken = (code, token) => write(TOKEN_KEY(code), token);
export const loadOrderToken = (code) => read(TOKEN_KEY(code));
export const savePaymentOrder = (providerRef, code) => write(PAYMENT_KEY(providerRef), code);
export const loadPaymentOrder = (providerRef) => read(PAYMENT_KEY(providerRef));
export const savePickupToken = (token) => write('hedix.pickup', token);
export const loadPickupToken = () => read('hedix.pickup');

export function newIdempotencyKey() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export const CHECKOUT_REASONS = [
  'SOLD_OUT',
  'MACHINE_UNAVAILABLE',
  'NOT_FOR_SALE',
  'HOLD_EXPIRED',
  'PICKUP_TOO_SOON',
  'PICKUP_TOO_FAR',
  'PICKUP_INVALID',
  'WALLET_CODE_INVALID',
  'WALLET_INSUFFICIENT',
  'PROMO_INVALID',
  'PROMO_NOT_APPLICABLE',
  'PROMO_USED_UP',
  'PROMO_ALREADY_USED',
  'TOO_MANY_HOLDS',
];

export function checkoutErrorKey(apiError) {
  if (!apiError) return null;
  if (CHECKOUT_REASONS.includes(apiError.reason)) return `store.checkout.errors.${apiError.reason}`;
  if (apiError.status === 404) return 'store.checkout.errors.NOT_FOUND';
  if (apiError.status === 503) return 'store.checkout.errors.PAYMENT_START_FAILED';
  return null;
}

export const WAITING = ['HOLD_ACTIVE', 'PAYMENT_PENDING', 'PAID', 'RELEASING'];
export const STEPS = ['reserved', 'paid', 'ready'];

export function stepIndex(status) {
  if (status === 'HOLD_ACTIVE' || status === 'PAYMENT_PENDING') return 0;
  if (status === 'PAID') return 1;
  if (status === 'READY_FOR_PICKUP' || status === 'RELEASING' || status === 'FULFILLED') return 2;
  return -1;
}

export const isWaiting = (status) => WAITING.includes(status);
export const canPay = (order) =>
  Boolean(order && order.payment && order.payment.checkoutUrl) &&
  (order.status === 'HOLD_ACTIVE' || order.status === 'PAYMENT_PENDING');

export const RELEASE_STEPS = ['sent', 'received', 'opened', 'done'];
export function releaseStep(release) {
  if (!release) return -1;
  if (release.status === 'CONFIRMED') return 3;
  if (release.lockReleased) return 2;
  if (release.received) return 1;
  return 0;
}

export function secondsLeft(holdExpiresAt, now = Date.now()) {
  if (!holdExpiresAt) return 0;
  return Math.max(0, Math.floor((new Date(holdExpiresAt).getTime() - now) / 1000));
}

export function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function internalPath(url, origin = globalThis.location ? globalThis.location.origin : '') {
  try {
    const u = new URL(url, origin || 'http://localhost');
    return u.origin === origin || !origin ? `${u.pathname}${u.search}` : null;
  } catch {
    return null;
  }
}

export function exponentOf(countries, currencyCode) {
  const hit = (countries || []).find((c) => c.currency && c.currency.code === currencyCode);
  return hit ? hit.currency.exponent : 2;
}
