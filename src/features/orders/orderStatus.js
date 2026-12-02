export const ORDER_STATUSES = [
  'HOLD_ACTIVE',
  'PAYMENT_PENDING',
  'PAID',
  'READY_FOR_PICKUP',
  'RELEASING',
  'FULFILLED',
  'HOLD_EXPIRED',
  'PAYMENT_FAILED',
  'RELEASE_FAILED',
  'REVIEW_REQUIRED',
  'REFUND_PENDING',
  'REFUNDED',
];

export const ORDER_TONE = {
  HOLD_ACTIVE: 'warning',
  PAYMENT_PENDING: 'warning',
  PAID: 'success',
  READY_FOR_PICKUP: 'success',
  RELEASING: 'warning',
  FULFILLED: 'success',
  HOLD_EXPIRED: 'neutral',
  PAYMENT_FAILED: 'danger',
  RELEASE_FAILED: 'danger',
  REVIEW_REQUIRED: 'danger',
  REFUND_PENDING: 'warning',
  REFUNDED: 'neutral',
};

export const PAYMENT_TONE = {
  PENDING: 'warning',
  CAPTURED: 'success',
  FAILED: 'danger',
  CANCELLED: 'neutral',
};

export const COMMAND_TONE = {
  PENDING: 'warning',
  SENT: 'warning',
  RECEIVED: 'warning',
  CONFIRMED: 'success',
  FAILED: 'danger',
  UNKNOWN: 'danger',
};

export function reviewOutcomes(order) {
  if (!order || !order.paidAt) return [];
  if (order.status === 'REVIEW_REQUIRED')
    return ['FULFILLED', 'READY_FOR_PICKUP', 'REFUND_PENDING'];
  if (order.status === 'RELEASE_FAILED') return ['READY_FOR_PICKUP', 'REFUND_PENDING'];
  return [];
}

export function currencyExponent(countries, currencyCode) {
  for (const country of countries || []) {
    const hit = (country.currencies || []).find((c) => c.currencyCode === currencyCode);
    if (hit) return hit.minorUnitExponent;
  }
  return 2;
}
