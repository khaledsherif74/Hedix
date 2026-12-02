export const ENTITY_TYPES = ['country', 'partner', 'location', 'user', 'role', 'setting'];

export const startOfDayIso = (ymd) => new Date(`${ymd}T00:00:00`).toISOString();
export const endOfDayIso = (ymd) => new Date(`${ymd}T23:59:59.999`).toISOString();

export function buildAuditParams({ page, pageSize = 20, entityType, action, countryId, from, to }) {
  const params = { page, pageSize };
  if (entityType) params.entityType = entityType;
  if (action && action.trim()) params.action = action.trim();
  if (countryId) params.countryId = countryId;
  if (from) params.from = startOfDayIso(from);
  if (to) params.to = endOfDayIso(to);
  return params;
}

export const shortId = (id) => (id ? id.slice(0, 8) : '');

export const prettyJson = (value) =>
  value === null || value === undefined ? '' : JSON.stringify(value, null, 2);

export function diffFields(before, after) {
  const a = before && typeof before === 'object' ? before : {};
  const b = after && typeof after === 'object' ? after : {};
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]))
    .sort()
    .map((key) => ({ key, before: a[key], after: b[key] }));
}
