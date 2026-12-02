import { describe, expect, it } from 'vitest';
import {
  buildRoleUpdate,
  canEditRole,
  groupPermissions,
  roleToValues,
  togglePermission,
  toRoleCreatePayload,
  validateRole,
} from './roleForm';

describe('groupPermissions', () => {
  it('groups by resource and sorts resources and actions', () => {
    const groups = groupPermissions([
      { code: 'users:write' },
      { code: 'countries:read' },
      { code: 'users:read' },
      { code: 'audit:read' },
    ]);
    expect(groups.map((g) => g.resource)).toEqual(['audit', 'countries', 'users']);
    expect(groups[2].items.map((i) => i.action)).toEqual(['read', 'write']);
  });
});

describe('togglePermission', () => {
  it('adds without duplicates and removes', () => {
    expect(togglePermission(['a'], 'b', true)).toEqual(['a', 'b']);
    expect(togglePermission(['a', 'b'], 'b', true)).toEqual(['a', 'b']);
    expect(togglePermission(['a', 'b'], 'a', false)).toEqual(['b']);
  });
});

describe('validateRole and payloads', () => {
  it('checks the code format (after uppercasing) and name', () => {
    expect(validateRole({ code: 'sales_lead', name: 'Sales' }, { isNew: true })).toEqual({});
    expect(validateRole({ code: '1ab', name: 'x' }, { isNew: true }).code).toBeDefined();
    expect(validateRole({ code: 'ab', name: 'x' }, { isNew: true }).code).toBeDefined();
    expect(validateRole({ code: '', name: ' ' }, { isNew: false }).name).toBeDefined();
  });
  it('builds a create payload with sorted permissions', () => {
    expect(
      toRoleCreatePayload({ code: 'sales', name: ' Sales ', permissions: ['b', 'a'] }),
    ).toEqual({
      code: 'SALES',
      name: 'Sales',
      permissions: ['a', 'b'],
    });
  });
  it('sends only what changed on update', () => {
    const role = { name: 'Analyst', permissions: ['b', 'a'] };
    expect(buildRoleUpdate(role, roleToValues({ code: 'X', ...role }))).toEqual({});
    expect(buildRoleUpdate(role, { name: 'New', permissions: ['a', 'b'] })).toEqual({
      name: 'New',
    });
    expect(buildRoleUpdate(role, { name: 'Analyst', permissions: ['a'] })).toEqual({
      permissions: ['a'],
    });
  });
});

describe('canEditRole', () => {
  const actor = { permissions: ['a', 'b'], role: { id: 'mine' } };
  const role = (over) => ({ id: 'r1', isGlobal: false, permissions: ['a'], ...over });
  it('needs the write permission', () => {
    expect(canEditRole(actor, role(), false)).toBe(false);
    expect(canEditRole(actor, role(), true)).toBe(true);
  });
  it('blocks global roles, your own role and roles with permissions you lack', () => {
    expect(canEditRole(actor, role({ isGlobal: true }), true)).toBe(false);
    expect(canEditRole(actor, role({ id: 'mine' }), true)).toBe(false);
    expect(canEditRole(actor, role({ permissions: ['a', 'z'] }), true)).toBe(false);
  });
});
