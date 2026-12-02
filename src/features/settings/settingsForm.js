export const settingKind = (setting) =>
  typeof setting.default === 'boolean' ? 'boolean' : 'number';

export const toDraft = (setting) =>
  settingKind(setting) === 'boolean' ? Boolean(setting.value) : String(setting.value);

export function parseSetting(setting, draft) {
  if (settingKind(setting) === 'boolean') return { value: Boolean(draft) };
  const text = String(draft).trim();
  const number = Number(text);
  if (text === '' || !Number.isInteger(number)) return { error: 'settings.errors.integerRequired' };
  return { value: number };
}

export const isDirty = (setting, draft) => {
  const parsed = parseSetting(setting, draft);
  return parsed.error ? true : parsed.value !== setting.value;
};
