export const NAV = [
  {
    key: 'main',
    labelKey: null,
    items: [
      {
        key: 'overview',
        path: '/admin',
        end: true,
        icon: 'LayoutDashboard',
        labelKey: 'nav.overview',
        permission: null,
        enabled: true,
      },
      {
        key: 'operations',
        path: '/admin/operations',
        icon: 'Siren',
        labelKey: 'nav.operations',
        permission: 'machines:read',
        enabled: true,
      },
    ],
  },
  {
    key: 'business',
    labelKey: 'nav.groups.business',
    items: [
      {
        key: 'countries',
        path: '/admin/countries',
        icon: 'Globe',
        labelKey: 'nav.countries',
        permission: 'countries:read',
        enabled: true,
      },
      {
        key: 'partners',
        path: '/admin/partners',
        icon: 'Building2',
        labelKey: 'nav.partners',
        permission: 'partners:read',
        enabled: true,
      },
      {
        key: 'locations',
        path: '/admin/locations',
        icon: 'MapPin',
        labelKey: 'nav.locations',
        permission: 'locations:read',
        enabled: true,
      },
    ],
  },
  {
    key: 'catalog',
    labelKey: 'nav.groups.catalog',
    items: [
      {
        key: 'products',
        path: '/admin/products',
        icon: 'Package',
        labelKey: 'nav.products',
        permission: 'products:read',
        enabled: true,
      },
      {
        key: 'categories',
        path: '/admin/categories',
        icon: 'FolderTree',
        labelKey: 'nav.categories',
        permission: 'products:read',
        enabled: true,
      },
      {
        key: 'promotions',
        path: '/admin/promotions',
        icon: 'BadgePercent',
        labelKey: 'nav.promotions',
        permission: 'pricebooks:read',
        enabled: true,
      },
    ],
  },
  {
    key: 'commerce',
    labelKey: 'nav.groups.commerce',
    items: [
      {
        key: 'orders',
        path: '/admin/orders',
        icon: 'ShoppingBag',
        labelKey: 'nav.orders',
        permission: 'orders:read',
        enabled: true,
      },
      {
        key: 'wallets',
        path: '/admin/wallets',
        icon: 'Wallet',
        labelKey: 'nav.wallets',
        permission: 'orders:read',
        enabled: true,
      },
      {
        key: 'finance',
        path: '/admin/finance',
        icon: 'Landmark',
        labelKey: 'nav.finance',
        permission: 'finance:read',
        enabled: true,
      },
    ],
  },
  {
    key: 'inventory',
    labelKey: 'nav.groups.inventory',
    items: [
      {
        key: 'stock',
        path: '/admin/inventory/stock',
        icon: 'Boxes',
        labelKey: 'nav.stock',
        permission: 'inventory:read',
        enabled: true,
      },
      {
        key: 'units',
        path: '/admin/inventory/units',
        icon: 'QrCode',
        labelKey: 'nav.units',
        permission: 'inventory:read',
        enabled: true,
      },
      {
        key: 'receive',
        path: '/admin/inventory/receive',
        icon: 'PackagePlus',
        labelKey: 'nav.receive',
        permission: 'inventory:write',
        enabled: true,
      },
      {
        key: 'movements',
        path: '/admin/inventory/movements',
        icon: 'ArrowLeftRight',
        labelKey: 'nav.movements',
        permission: 'inventory:read',
        enabled: true,
      },
      {
        key: 'warehouses',
        path: '/admin/warehouses',
        icon: 'Warehouse',
        labelKey: 'nav.warehouses',
        permission: 'inventory:read',
        enabled: true,
      },
    ],
  },
  {
    key: 'machines',
    labelKey: 'nav.groups.machines',
    items: [
      {
        key: 'machines',
        path: '/admin/machines',
        icon: 'Cpu',
        labelKey: 'nav.machines',
        permission: 'machines:read',
        enabled: true,
      },
      {
        key: 'refill',
        path: '/admin/refill',
        icon: 'ClipboardList',
        labelKey: 'nav.refill',
        permission: 'refill:read',
        enabled: true,
      },
    ],
  },
  {
    key: 'system',
    labelKey: 'nav.groups.system',
    items: [
      {
        key: 'reports',
        path: '/admin/reports',
        icon: 'BarChart3',
        labelKey: 'nav.reports',
        permission: 'reports:read',
        enabled: true,
      },
      {
        key: 'users',
        path: '/admin/users',
        icon: 'Users',
        labelKey: 'nav.users',
        permission: 'users:read',
        enabled: true,
      },
      {
        key: 'roles',
        path: '/admin/roles',
        icon: 'ShieldCheck',
        labelKey: 'nav.roles',
        permission: 'roles:read',
        enabled: true,
      },
      {
        key: 'audit',
        path: '/admin/audit-logs',
        icon: 'ScrollText',
        labelKey: 'nav.audit',
        permission: 'audit:read',
        enabled: true,
      },
      {
        key: 'notifications',
        path: '/admin/notifications',
        icon: 'Mail',
        labelKey: 'nav.notifications',
        permission: 'settings:read',
        enabled: true,
      },
      {
        key: 'settings',
        path: '/admin/settings',
        icon: 'Settings',
        labelKey: 'nav.settings',
        permission: 'settings:read',
        enabled: true,
      },
    ],
  },
];

export function visibleNav(user, nav = NAV) {
  const perms = new Set((user && user.permissions) || []);
  return nav
    .map((group) => ({
      ...group,
      items: group.items.filter((i) => i.enabled && (!i.permission || perms.has(i.permission))),
    }))
    .filter((group) => group.items.length > 0);
}

export const TAB_GROUPS = [
  { key: 'overview', labelKey: 'nav.tabs.overview', items: ['overview', 'operations'] },
  {
    key: 'business',
    labelKey: 'nav.tabs.business',
    items: ['countries', 'partners', 'locations', 'products', 'categories', 'promotions'],
  },
  { key: 'commerce', labelKey: 'nav.tabs.commerce', items: ['orders', 'wallets', 'finance'] },
  {
    key: 'machineOps',
    labelKey: 'nav.tabs.machineOps',
    items: ['machines', 'refill', 'stock', 'units', 'receive', 'movements', 'warehouses'],
  },
  {
    key: 'system',
    labelKey: 'nav.tabs.system',
    items: ['reports', 'users', 'roles', 'audit', 'notifications', 'settings'],
  },
];

const PATH_ALIASES = [['/admin/inventory/qr-sheet', 'units']];

export function tabsFor(user, nav = NAV, groups = TAB_GROUPS) {
  const byKey = new Map();
  for (const group of visibleNav(user, nav))
    for (const item of group.items) byKey.set(item.key, item);
  return groups
    .map((tab) => {
      const items = tab.items.map((k) => byKey.get(k)).filter(Boolean);
      return { key: tab.key, labelKey: tab.labelKey, path: items[0] && items[0].path, items };
    })
    .filter((tab) => tab.items.length > 0);
}

const under = (pathname, path) => pathname === path || pathname.startsWith(`${path}/`);

export function activeItemKey(pathname, nav = NAV) {
  const alias = PATH_ALIASES.find(([path]) => under(pathname, path));
  if (alias) return alias[1];
  let best = null;
  for (const group of nav)
    for (const item of group.items) {
      const hit = item.end ? pathname === item.path : under(pathname, item.path);
      if (hit && (!best || item.path.length > best.path.length)) best = item;
    }
  return best ? best.key : null;
}

export function activeTabKey(tabs, pathname) {
  const key = activeItemKey(pathname);
  const tab = tabs.find((t) => t.items.some((i) => i.key === key));
  return tab ? tab.key : null;
}
