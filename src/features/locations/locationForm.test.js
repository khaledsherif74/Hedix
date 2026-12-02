import { describe, expect, it } from 'vitest';
import {
  emptyLocation,
  locationToValues,
  partnersForCountry,
  toLocationPayload,
  validateLocation,
} from './locationForm';

const valid = {
  ...emptyLocation,
  code: 'cai-01',
  name: 'Cairo 1',
  countryId: 'c1',
  timezone: 'Africa/Cairo',
};

describe('validateLocation', () => {
  it('accepts a valid location', () => {
    expect(validateLocation(valid, { isNew: true })).toEqual({});
  });
  it('rejects unknown time zones and empty ones', () => {
    expect(
      validateLocation({ ...valid, timezone: 'Mars/Base' }, { isNew: true }).timezone,
    ).toBeDefined();
    expect(validateLocation({ ...valid, timezone: '' }, { isNew: false }).timezone).toBeDefined();
  });
  it('requires code and country on create only', () => {
    const errors = validateLocation(
      { ...emptyLocation, name: 'X', timezone: 'Asia/Beirut' },
      { isNew: true },
    );
    expect(Object.keys(errors).sort()).toEqual(['code', 'countryId']);
    expect(
      validateLocation({ ...emptyLocation, name: 'X', timezone: 'Asia/Beirut' }, { isNew: false }),
    ).toEqual({});
  });
});

describe('toLocationPayload', () => {
  it('turns blanks into null and uppercases the code on create', () => {
    expect(toLocationPayload(valid, { isNew: true })).toEqual({
      code: 'CAI-01',
      countryId: 'c1',
      name: 'Cairo 1',
      partnerId: null,
      address: null,
      city: null,
      timezone: 'Africa/Cairo',
    });
  });
  it('omits code and countryId on update and can clear the partner', () => {
    const body = toLocationPayload({ ...valid, partnerId: '', isActive: false }, { isNew: false });
    expect(body).not.toHaveProperty('code');
    expect(body).not.toHaveProperty('countryId');
    expect(body).toMatchObject({ partnerId: null, isActive: false });
  });
});

describe('helpers', () => {
  it('offers only partners from the location country (D-039)', () => {
    const partners = [
      { id: 'a', countryId: 'EG' },
      { id: 'b', countryId: 'TR' },
    ];
    expect(partnersForCountry(partners, 'EG').map((p) => p.id)).toEqual(['a']);
    expect(partnersForCountry(partners, '')).toEqual([]);
  });
  it('maps null API fields to empty strings', () => {
    expect(
      locationToValues({
        code: 'A',
        name: 'N',
        countryId: 'c',
        partnerId: null,
        address: null,
        city: null,
        timezone: 'Africa/Cairo',
        isActive: true,
      }),
    ).toMatchObject({ partnerId: '', address: '', city: '' });
  });
});
