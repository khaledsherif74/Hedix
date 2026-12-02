import { describe, expect, it } from 'vitest';
import { NAV, visibleNav } from './navConfig';

const keys = (groups) => groups.flatMap((g) => g.items.map((i) => i.key));

describe('visibleNav', () => {
  it('shows only the overview to a user with no matching permission', () => {
    expect(keys(visibleNav({ permissions: ['unknown:read'] }))).toEqual(['overview']);
  });

  it('shows Orders to a user with orders:read', () => {
    expect(keys(visibleNav({ permissions: ['orders:read'] }))).toEqual([
      'overview',
      'orders',
      'wallets',
    ]);
  });

  it('adds exactly the screens the user can read', () => {
    const user = { permissions: ['countries:read', 'partners:read', 'audit:read'] };
    expect(keys(visibleNav(user))).toEqual(['overview', 'countries', 'partners', 'audit']);
  });

  it('shows every screen to a user holding every read permission', () => {
    const all = NAV.flatMap((g) => g.items.map((i) => i.permission)).filter(Boolean);
    expect(keys(visibleNav({ permissions: all }))).toEqual([
      'overview',
      'operations',
      'countries',
      'partners',
      'locations',
      'products',
      'categories',
      'promotions',
      'orders',
      'wallets',
      'finance',
      'stock',
      'units',
      'receive',
      'movements',
      'warehouses',
      'machines',
      'refill',
      'reports',
      'users',
      'roles',
      'audit',
      'notifications',
      'settings',
    ]);
  });

  it('hides entries flagged enabled: false', () => {
    const nav = NAV.map((g) => ({
      ...g,
      items: g.items.map((i) => ({ ...i, enabled: i.key !== 'partners' })),
    }));
    expect(keys(visibleNav({ permissions: ['partners:read'] }, nav))).toEqual(['overview']);
  });

  it('drops empty groups', () => {
    const groups = visibleNav({ permissions: [] });
    expect(groups.every((g) => g.items.length > 0)).toBe(true);
  });

  it('handles a missing user', () => {
    expect(keys(visibleNav(null))).toEqual(['overview']);
  });

  it('every nav label has a translation key under nav.*', () => {
    for (const g of NAV) for (const i of g.items) expect(i.labelKey.startsWith('nav.')).toBe(true);
  });
});
