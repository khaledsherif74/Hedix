import { describe, expect, it } from 'vitest';
import {
  buildUserUpdate,
  emptyUser,
  normalizeScopes,
  passwordIssue,
  toUserCreatePayload,
  userToValues,
  validateUser,
} from './userForm';

const apiUser = {
  id: 'u1',
  email: 'a@b.co',
  fullName: 'Ann',
  locale: 'en',
  isActive: true,
  role: { id: 'r-analyst', code: 'ANALYST', name: 'Analyst' },
  scopes: [{ countryId: 'EG', locationId: null }],
};
const form = (over = {}) => ({ ...userToValues(apiUser), ...over });

describe('passwordIssue', () => {
  it('needs 8 characters and at most 72 bytes', () => {
    expect(passwordIssue('a'.repeat(7))).toMatch(/passwordShort/);
    expect(passwordIssue('a'.repeat(8))).toBeNull();
    expect(passwordIssue('a'.repeat(72))).toBeNull();
    expect(passwordIssue('a'.repeat(73))).toMatch(/passwordLong/);
    expect(passwordIssue('é'.repeat(37))).toMatch(/passwordLong/);
  });
});

describe('normalizeScopes', () => {
  it('drops blank countries, dedupes, sorts and nulls blank locations', () => {
    expect(
      normalizeScopes([
        { countryId: 'TR', locationId: '' },
        { countryId: '', locationId: '' },
        { countryId: 'EG', locationId: 'l1' },
        { countryId: 'EG', locationId: 'l1' },
      ]),
    ).toEqual([
      { countryId: 'EG', locationId: 'l1' },
      { countryId: 'TR', locationId: null },
    ]);
  });
});

describe('validateUser', () => {
  const create = {
    ...emptyUser,
    email: 'a@b.co',
    fullName: 'Ann',
    roleId: 'r',
    password: 'a'.repeat(12),
    scopes: [{ countryId: 'EG', locationId: '' }],
  };
  it('accepts a valid new scoped user', () => {
    expect(validateUser(create, { isNew: true, roleIsGlobal: false })).toEqual({});
  });
  it('requires email, name, password and role on create', () => {
    const errors = validateUser(emptyUser, { isNew: true, roleIsGlobal: false });
    expect(Object.keys(errors).sort()).toEqual(['email', 'fullName', 'password', 'roleId']);
  });
  it('requires a scope for non-global roles but not for global ones', () => {
    expect(
      validateUser({ ...create, scopes: [] }, { isNew: true, roleIsGlobal: false }).scopes,
    ).toBeDefined();
    expect(
      validateUser(
        { ...create, scopes: [{ countryId: '', locationId: '' }] },
        { isNew: true, roleIsGlobal: false },
      ).scopes,
    ).toMatch(/scopeCountry/);
    expect(validateUser({ ...create, scopes: [] }, { isNew: true, roleIsGlobal: true })).toEqual(
      {},
    );
  });
  it('does not ask for email or password when editing', () => {
    expect(validateUser(form(), { isNew: false, roleIsGlobal: false })).toEqual({});
  });
});

describe('toUserCreatePayload', () => {
  it('lowercases email and sends no scopes for global roles', () => {
    const values = {
      ...emptyUser,
      email: ' Ann@B.CO ',
      fullName: ' Ann ',
      roleId: 'r',
      password: 'p',
      scopes: [{ countryId: 'EG', locationId: '' }],
    };
    expect(toUserCreatePayload(values, { roleIsGlobal: true })).toMatchObject({
      email: 'ann@b.co',
      fullName: 'Ann',
      scopes: [],
    });
    expect(toUserCreatePayload(values, { roleIsGlobal: false }).scopes).toEqual([
      { countryId: 'EG', locationId: null },
    ]);
  });
});

describe('buildUserUpdate', () => {
  it('sends nothing when nothing changed', () => {
    expect(buildUserUpdate(apiUser, form(), { roleIsGlobal: false })).toEqual({});
  });
  it('sends only profile fields for a profile edit (own-account safe, D-034)', () => {
    const body = buildUserUpdate(apiUser, form({ fullName: 'Ann B', locale: 'ar' }), {
      roleIsGlobal: false,
    });
    expect(body).toEqual({ fullName: 'Ann B', locale: 'ar' });
    expect(body).not.toHaveProperty('roleId');
    expect(body).not.toHaveProperty('isActive');
    expect(body).not.toHaveProperty('scopes');
  });
  it('sends isActive only when toggled', () => {
    expect(buildUserUpdate(apiUser, form({ isActive: false }), { roleIsGlobal: false })).toEqual({
      isActive: false,
    });
  });
  it('sends scopes when they change', () => {
    const body = buildUserUpdate(
      apiUser,
      form({ scopes: [{ countryId: 'EG', locationId: 'l1' }] }),
      { roleIsGlobal: false },
    );
    expect(body).toEqual({ scopes: [{ countryId: 'EG', locationId: 'l1' }] });
  });
  it('ignores a different order or duplicates of the same scopes', () => {
    const two = {
      ...apiUser,
      scopes: [
        { countryId: 'EG', locationId: null },
        { countryId: 'TR', locationId: null },
      ],
    };
    const reordered = {
      ...userToValues(two),
      scopes: [
        { countryId: 'TR', locationId: '' },
        { countryId: 'EG', locationId: '' },
        { countryId: 'EG', locationId: '' },
      ],
    };
    expect(buildUserUpdate(two, reordered, { roleIsGlobal: false })).toEqual({});
  });
  it('always sends scopes together with a role change, empty for global roles', () => {
    expect(buildUserUpdate(apiUser, form({ roleId: 'r-sa' }), { roleIsGlobal: true })).toEqual({
      roleId: 'r-sa',
      scopes: [],
    });
    expect(buildUserUpdate(apiUser, form({ roleId: 'r-bm' }), { roleIsGlobal: false })).toEqual({
      roleId: 'r-bm',
      scopes: [{ countryId: 'EG', locationId: null }],
    });
  });
});
