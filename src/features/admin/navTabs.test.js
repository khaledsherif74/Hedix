import { describe, expect, it } from 'vitest';
import { NAV, TAB_GROUPS, activeItemKey, activeTabKey, tabsFor, visibleNav } from './navConfig';

const allItems = NAV.flatMap((g) => g.items);
const userWith = (permissions) => ({ permissions });

describe('TAB_GROUPS', () => {
  it('places every nav item in exactly one tab', () => {
    const placed = TAB_GROUPS.flatMap((t) => t.items);
    expect([...placed].sort()).toEqual(allItems.map((i) => i.key).sort());
    expect(new Set(placed).size).toBe(placed.length);
  });
});

describe('tabsFor', () => {
  it('shows a user with only the overview just that tab', () => {
    const tabs = tabsFor(userWith([]));
    expect(tabs.map((t) => t.key)).toEqual(['overview']);
  });

  it('hides tabs and items the user has no permission for', () => {
    const tabs = tabsFor(userWith(['machines:read', 'inventory:read']));
    expect(tabs.map((t) => t.key)).toEqual(['overview', 'machineOps']);
    expect(tabs[1].items.map((i) => i.key)).toEqual([
      'machines',
      'stock',
      'units',
      'movements',
      'warehouses',
    ]);
    expect(tabs[1].path).toBe('/admin/machines');
  });

  it('gives a super admin every item, same as visibleNav', () => {
    const perms = [...new Set(allItems.map((i) => i.permission).filter(Boolean))];
    const tabs = tabsFor(userWith(perms));
    const count = tabs.reduce((n, t) => n + t.items.length, 0);
    expect(count).toBe(visibleNav(userWith(perms)).reduce((n, g) => n + g.items.length, 0));
    expect(tabs.map((t) => t.key)).toEqual([
      'overview',
      'business',
      'commerce',
      'machineOps',
      'system',
    ]);
  });

  it('puts Orders in the Commerce tab', () => {
    const tabs = tabsFor(userWith(['orders:read']));
    expect(tabs.map((t) => t.key)).toEqual(['overview', 'commerce']);
    expect(tabs[1].path).toBe('/admin/orders');
  });

  it('handles a missing user', () => {
    expect(tabsFor(null).map((t) => t.key)).toEqual(['overview']);
  });
});

describe('activeItemKey / activeTabKey', () => {
  it.each([
    ['/admin', 'overview'],
    ['/admin/countries', 'countries'],
    ['/admin/products/abc', 'products'],
    ['/admin/machines/abc/labels', 'machines'],
    ['/admin/inventory/units', 'units'],
    ['/admin/inventory/qr-sheet', 'units'],
    ['/admin/refill/xyz', 'refill'],
    ['/admin/orders/abc', 'orders'],
    ['/admin/audit-logs', 'audit'],
  ])('%s belongs to %s', (path, key) => {
    expect(activeItemKey(path)).toBe(key);
  });

  it('returns null for unknown paths', () => {
    expect(activeItemKey('/admin/nope')).toBeNull();
    expect(activeItemKey('/admin/machinesx')).toBeNull();
  });

  it('resolves the tab owning a path', () => {
    const tabs = tabsFor(userWith(allItems.map((i) => i.permission).filter(Boolean)));
    expect(activeTabKey(tabs, '/admin/inventory/qr-sheet')).toBe('machineOps');
    expect(activeTabKey(tabs, '/admin/users')).toBe('system');
    expect(activeTabKey(tabs, '/admin/nope')).toBeNull();
  });
});
