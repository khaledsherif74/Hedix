import { describe, expect, it } from 'vitest';
import { canGrantRole } from './rbac';

const actor = { isGlobal: false, permissions: ['users:read', 'users:write', 'locations:read'] };

describe('canGrantRole', () => {
  it('allows roles whose permissions are a subset of the actor', () => {
    expect(canGrantRole(actor, { isGlobal: false, permissions: ['locations:read'] })).toBe(true);
    expect(canGrantRole(actor, { isGlobal: false, permissions: [] })).toBe(true);
  });
  it('refuses roles with a permission the actor lacks', () => {
    expect(canGrantRole(actor, { isGlobal: false, permissions: ['countries:write'] })).toBe(false);
  });
  it('refuses global roles unless the actor is global', () => {
    expect(canGrantRole(actor, { isGlobal: true, permissions: [] })).toBe(false);
    expect(
      canGrantRole({ isGlobal: true, permissions: ['a'] }, { isGlobal: true, permissions: ['a'] }),
    ).toBe(true);
  });
  it('refuses when there is no actor', () => {
    expect(canGrantRole(null, { isGlobal: false, permissions: [] })).toBe(false);
  });
});
