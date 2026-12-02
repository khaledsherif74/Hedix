export function canGrantRole(actor, role) {
  if (!actor) return false;
  if (role.isGlobal && !actor.isGlobal) return false;
  const held = new Set(actor.permissions);
  return role.permissions.every((p) => held.has(p));
}
