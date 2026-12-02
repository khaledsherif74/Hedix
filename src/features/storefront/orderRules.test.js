import { beforeEach, describe, expect, it } from 'vitest';
import {
  canPay,
  checkoutErrorKey,
  exponentOf,
  formatCountdown,
  internalPath,
  isWaiting,
  loadOrderToken,
  loadPaymentOrder,
  newIdempotencyKey,
  saveOrderToken,
  savePaymentOrder,
  secondsLeft,
  stepIndex,
} from './orderRules';

beforeEach(() => sessionStorage.clear());

describe('order token storage', () => {
  it('keeps the token per order code in this tab only, case-insensitive on the code', () => {
    saveOrderToken('ord-10001', 'hot_abc');
    expect(loadOrderToken('ORD-10001')).toBe('hot_abc');
    expect(loadOrderToken('ORD-10002')).toBeNull();
    expect(localStorage.getItem('hedix.order.ORD-10001')).toBeNull();
  });

  it('remembers which order a payment belongs to', () => {
    savePaymentOrder('mock_1', 'ORD-10001');
    expect(loadPaymentOrder('mock_1')).toBe('ORD-10001');
    expect(loadPaymentOrder('mock_2')).toBeNull();
  });
});

describe('newIdempotencyKey', () => {
  it('matches the server pattern and differs per attempt', () => {
    const a = newIdempotencyKey();
    expect(a).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
    expect(newIdempotencyKey()).not.toBe(a);
  });
});

describe('checkoutErrorKey', () => {
  it.each(['SOLD_OUT', 'MACHINE_UNAVAILABLE', 'NOT_FOR_SALE', 'HOLD_EXPIRED'])(
    'maps %s to its own message',
    (reason) => {
      expect(checkoutErrorKey({ status: 409, reason })).toBe(`store.checkout.errors.${reason}`);
    },
  );

  it('maps an unknown machine or product and a failed payment start', () => {
    expect(checkoutErrorKey({ status: 404 })).toBe('store.checkout.errors.NOT_FOUND');
    expect(checkoutErrorKey({ status: 503 })).toBe('store.checkout.errors.PAYMENT_START_FAILED');
  });

  it('leaves anything else to the generic error text', () => {
    expect(checkoutErrorKey({ status: 0, code: 'NETWORK_ERROR' })).toBeNull();
    expect(checkoutErrorKey({ status: 409, reason: 'SOMETHING_NEW' })).toBeNull();
    expect(checkoutErrorKey(null)).toBeNull();
  });
});

describe('status steps', () => {
  it('places every buyer-visible status', () => {
    expect(stepIndex('HOLD_ACTIVE')).toBe(0);
    expect(stepIndex('PAYMENT_PENDING')).toBe(0);
    expect(stepIndex('PAID')).toBe(1);
    expect(stepIndex('READY_FOR_PICKUP')).toBe(2);
    for (const s of ['PAYMENT_FAILED', 'HOLD_EXPIRED', 'REVIEW_REQUIRED', 'REFUND_PENDING']) {
      expect(stepIndex(s)).toBe(-1);
    }
  });

  it('waits (polls) only while the result is still open', () => {
    expect(isWaiting('PAYMENT_PENDING')).toBe(true);
    expect(isWaiting('PAID')).toBe(true);
    expect(isWaiting('READY_FOR_PICKUP')).toBe(false);
    expect(isWaiting('PAYMENT_FAILED')).toBe(false);
  });

  it('offers payment only while holding with a payment link', () => {
    const payment = { checkoutUrl: '/pay/mock/x' };
    expect(canPay({ status: 'PAYMENT_PENDING', payment })).toBe(true);
    expect(canPay({ status: 'PAYMENT_PENDING', payment: null })).toBe(false);
    expect(canPay({ status: 'HOLD_EXPIRED', payment })).toBe(false);
  });
});

describe('countdown', () => {
  it('counts whole seconds and never goes below zero', () => {
    const now = Date.parse('2026-11-28T10:00:00Z');
    expect(secondsLeft('2026-11-28T10:09:05.900Z', now)).toBe(545);
    expect(secondsLeft('2026-11-28T09:59:00Z', now)).toBe(0);
    expect(secondsLeft(null, now)).toBe(0);
  });

  it('formats minutes and seconds', () => {
    expect(formatCountdown(545)).toBe('9:05');
    expect(formatCountdown(0)).toBe('0:00');
  });
});

describe('internalPath', () => {
  it('keeps same-origin payment links inside the app and sends others out', () => {
    expect(internalPath('http://localhost:5173/pay/mock/abc', 'http://localhost:5173')).toBe(
      '/pay/mock/abc',
    );
    expect(internalPath('https://pay.example.com/x', 'http://localhost:5173')).toBeNull();
  });
});

describe('exponentOf', () => {
  it('reads the exponent from the store countries, 2 when unknown', () => {
    const countries = [{ code: 'LB', currency: { code: 'LBP', exponent: 0 } }];
    expect(exponentOf(countries, 'LBP')).toBe(0);
    expect(exponentOf(countries, 'EGP')).toBe(2);
  });
});
