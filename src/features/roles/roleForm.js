const CODE = /^[A-Z][A-Z0-9_]{2,39}$/;

export const emptyRole = { code: '', name: '', permissions: [] };

export const roleToValues = (r) => ({
  code: r.code,
  name: r.name,
  permissions: [...r.permissions],
});

export function groupPermissions(permissions) {
  const groups = new Map();
  for (const p of permissions) {
    const [resource, action] = p.code.split(':');
    if (!groups.has(resource)) groups.set(resource, []);
    groups.get(resource).push({ code: p.code, action, description: p.description });
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([resource, items]) => ({
      resource,
      items: items.sort((x, y) => x.action.localeCompare(y.action)),
    }));
}

export const togglePermission = (list, code, on) =>
  on ? [...new Set([...list, code])] : list.filter((c) => c !== code);

export function validateRole(values, { isNew }) {
  const errors = {};
  if (isNew && !CODE.test(values.code.trim().toUpperCase()))
    errors.code = 'roles.errors.codeFormat';
  if (!values.name.trim()) errors.name = 'roles.errors.nameRequired';
  return errors;
}

export const toRoleCreatePayload = (values) => ({
  code: values.code.trim().toUpperCase(),
  name: values.name.trim(),
  permissions: [...values.permissions].sort(),
});

export function buildRoleUpdate(original, values) {
  const body = {};
  if (values.name.trim() !== original.name) body.name = values.name.trim();
  const before = [...original.permissions].sort().join(',');
  const after = [...values.permissions].sort().join(',');
  if (before !== after) body.permissions = [...values.permissions].sort();
  return body;
}

export function canEditRole(actor, role, canWrite) {
  if (!canWrite || !actor || role.isGlobal || role.id === actor.role.id) return false;
  const held = new Set(actor.permissions);
  return role.permissions.every((p) => held.has(p));
}
