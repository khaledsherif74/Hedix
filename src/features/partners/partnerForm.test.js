import { describe, expect, it } from 'vitest';
import { emptyPartner, partnerToValues, toPartnerPayload, validatePartner } from './partnerForm';

const valid = { ...emptyPartner, code: 'hilton-cai', name: 'Hilton', countryId: 'c1' };

describe('validatePartner', () => {
  it('accepts a valid new partner', () => {
    expect(validatePartner(valid, { isNew: true })).toEqual({});
  });
  it('requires code format, name and country on create', () => {
    const errors = validatePartner({ ...emptyPartner }, { isNew: true });
    expect(Object.keys(errors).sort()).toEqual(['code', 'countryId', 'name']);
    expect(validatePartner({ ...valid, code: 'a' }, { isNew: true }).code).toBeDefined();
    expect(validatePartner({ ...valid, code: 'bad code!' }, { isNew: true }).code).toBeDefined();
  });
  it('does not require code or country when editing', () => {
    expect(validatePartner({ ...emptyPartner, name: 'X' }, { isNew: false })).toEqual({});
  });
  it('validates the contact email only when present', () => {
    expect(
      validatePartner({ ...valid, contactEmail: 'nope' }, { isNew: true }).contactEmail,
    ).toBeDefined();
    expect(validatePartner({ ...valid, contactEmail: 'a@b.co' }, { isNew: true })).toEqual({});
  });
});

describe('toPartnerPayload', () => {
  it('uppercases the code and nulls empty contact fields on create', () => {
    expect(toPartnerPayload({ ...valid, contactName: ' ' }, { isNew: true })).toEqual({
      code: 'HILTON-CAI',
      name: 'Hilton',
      countryId: 'c1',
      contactName: null,
      contactEmail: null,
      contactPhone: null,
    });
  });
  it('never sends code or countryId on update (immutable)', () => {
    const body = toPartnerPayload({ ...valid, isActive: false }, { isNew: false });
    expect(body).not.toHaveProperty('code');
    expect(body).not.toHaveProperty('countryId');
    expect(body.isActive).toBe(false);
  });
  it('round-trips an API partner into form values', () => {
    const values = partnerToValues({
      code: 'A',
      name: 'N',
      countryId: 'c',
      contactName: null,
      contactEmail: 'x@y.co',
      contactPhone: null,
      isActive: true,
    });
    expect(values).toMatchObject({ contactName: '', contactEmail: 'x@y.co', contactPhone: '' });
  });
});
