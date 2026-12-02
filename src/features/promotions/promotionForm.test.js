import { describe, expect, it } from 'vitest';
import {
  emptyPromotion,
  promotionToValues,
  toPromotionPayload,
  validatePromotion,
} from './promotionForm';

const v = (over) => ({ ...emptyPromotion, name: 'Sale', countryId: 'c-eg', ...over });

describe('validatePromotion', () => {
  it('needs a name, a country and a 1-100 percent', () => {
    expect(validatePromotion({ ...emptyPromotion }, 2)).toMatchObject({
      name: 'promotions.errors.nameRequired',
      countryId: 'promotions.errors.countryRequired',
      percent: 'promotions.errors.percent',
    });
    expect(validatePromotion(v({ percent: '15' }), 2)).toEqual({});
    expect(validatePromotion(v({ percent: '101' }), 2).percent).toBeDefined();
  });
  it('checks the code, the amount in the currency decimals and the dates', () => {
    const e = validatePromotion(
      v({
        kind: 'CODE',
        code: 'a b',
        type: 'FIXED',
        amount: '1.234',
        startsAt: '2026-12-02T10:00',
        endsAt: '2026-12-01T10:00',
        maxUses: '0',
      }),
      2,
    );
    expect(Object.keys(e).sort()).toEqual(['amount', 'code', 'endsAt', 'maxUses']);
    expect(validatePromotion(v({ type: 'FIXED', amount: '20' }), 0)).toEqual({});
  });
});

describe('toPromotionPayload', () => {
  it('fixed amount in minor units; code fields only for codes', () => {
    expect(toPromotionPayload(v({ type: 'FIXED', amount: '20.50' }), 2)).toEqual({
      name: 'Sale',
      kind: 'AUTOMATIC',
      countryId: 'c-eg',
      type: 'FIXED',
      amountMinor: '2050',
      startsAt: null,
      endsAt: null,
      isActive: true,
      productIds: [],
      machineIds: [],
    });
    const code = toPromotionPayload(
      v({ kind: 'CODE', code: ' summer10 ', percent: '10', maxUses: '', oncePerCustomer: true }),
      2,
    );
    expect(code).toMatchObject({
      code: 'SUMMER10',
      maxUses: null,
      oncePerCustomer: true,
      percent: 10,
    });
  });
  it('editing leaves out kind and country', () => {
    const body = toPromotionPayload(v({ percent: '5' }), 2, { editing: true });
    expect(body.kind).toBeUndefined();
    expect(body.countryId).toBeUndefined();
  });
  it('round-trips an API promotion', () => {
    const values = promotionToValues(
      {
        name: 'Fixed',
        kind: 'CODE',
        code: 'TEN',
        countryId: 'c-eg',
        type: 'FIXED',
        percent: null,
        amountMinor: '1000',
        startsAt: null,
        endsAt: null,
        maxUses: 5,
        oncePerCustomer: false,
        isActive: true,
        products: [{ id: 'p1' }],
        machines: [],
      },
      2,
    );
    expect(values).toMatchObject({ amount: '10.00', maxUses: '5', productIds: ['p1'] });
    expect(toPromotionPayload(values, 2).amountMinor).toBe('1000');
  });
});
