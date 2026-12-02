const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emptyUser = {
  email: '',
  fullName: '',
  locale: 'en',
  roleId: '',
  password: '',
  isActive: true,
  scopes: [],
};
export const emptyScope = () => ({ countryId: '', locationId: '' });

export const userToValues = (u) => ({
  email: u.email,
  fullName: u.fullName,
  locale: u.locale,
  roleId: u.role.id,
  password: '',
  isActive: u.isActive,
  scopes: u.scopes.map((s) => ({ countryId: s.countryId, locationId: s.locationId || '' })),
});

export function passwordIssue(password) {
  if (password.length < 8) return 'users.errors.passwordShort';
  if (new TextEncoder().encode(password).length > 72) return 'users.errors.passwordLong';
  return null;
}

export function normalizeScopes(scopes) {
  const map = new Map();
  for (const s of scopes) {
    if (!s.countryId) continue;
    const locationId = s.locationId || null;
    map.set(`${s.countryId}:${locationId || ''}`, { countryId: s.countryId, locationId });
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
}

export function validateUser(values, { isNew, roleIsGlobal }) {
  const errors = {};
  if (isNew && !EMAIL.test(values.email.trim())) errors.email = 'users.errors.emailFormat';
  if (!values.fullName.trim()) errors.fullName = 'users.errors.nameRequired';
  if (isNew) {
    const issue = passwordIssue(values.password);
    if (issue) errors.password = issue;
  }
  if (!values.roleId) errors.roleId = 'users.errors.roleRequired';
  if (values.roleId && !roleIsGlobal) {
    if (values.scopes.length === 0) errors.scopes = 'users.errors.scopeRequired';
    else if (values.scopes.some((s) => !s.countryId)) errors.scopes = 'users.errors.scopeCountry';
  }
  return errors;
}

export const toUserCreatePayload = (values, { roleIsGlobal }) => ({
  email: values.email.trim().toLowerCase(),
  fullName: values.fullName.trim(),
  locale: values.locale,
  roleId: values.roleId,
  password: values.password,
  isActive: values.isActive,
  scopes: roleIsGlobal ? [] : normalizeScopes(values.scopes),
});

export function buildUserUpdate(original, values, { roleIsGlobal }) {
  const body = {};
  if (values.fullName.trim() !== original.fullName) body.fullName = values.fullName.trim();
  if (values.locale !== original.locale) body.locale = values.locale;
  if (values.isActive !== original.isActive) body.isActive = values.isActive;
  if (values.roleId !== original.role.id) body.roleId = values.roleId;

  const next = roleIsGlobal ? [] : normalizeScopes(values.scopes);
  const previous = normalizeScopes(original.scopes);

  if (body.roleId !== undefined || JSON.stringify(next) !== JSON.stringify(previous))
    body.scopes = next;
  return body;
}

export const scopeSummary = (user) => (user.scopes.length === 0 ? 'global' : 'scoped');
