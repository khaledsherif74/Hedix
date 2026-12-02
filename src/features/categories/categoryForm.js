import { LOCALE_CODES } from '../../i18n';

export const emptyCategory = {
  parentId: '',
  sortOrder: '0',
  isActive: true,
  names: { en: '', ar: '', tr: '' },
};

export const categoryToValues = (c) => ({
  parentId: c.parentId || '',
  sortOrder: String(c.sortOrder),
  isActive: c.isActive,
  names: Object.fromEntries(
    LOCALE_CODES.map((l) => [l, (c.translations[l] && c.translations[l].name) || '']),
  ),
});

export function validateCategory(values) {
  const errors = {};
  if (!values.names.en.trim()) errors.en = 'categories.errors.nameRequired';
  const order = Number(values.sortOrder);
  if (values.sortOrder === '' || !Number.isInteger(order) || order < 0)
    errors.sortOrder = 'categories.errors.sortOrder';
  return errors;
}

export function toCategoryCreatePayload(values) {
  const translations = { en: { name: values.names.en.trim() } };
  for (const l of ['ar', 'tr'])
    if (values.names[l].trim()) translations[l] = { name: values.names[l].trim() };
  return {
    parentId: values.parentId || null,
    sortOrder: Number(values.sortOrder),
    isActive: values.isActive,
    translations,
  };
}

export function buildCategoryUpdate(original, values) {
  const body = {};
  if ((values.parentId || null) !== original.parentId) body.parentId = values.parentId || null;
  if (Number(values.sortOrder) !== original.sortOrder) body.sortOrder = Number(values.sortOrder);
  if (values.isActive !== original.isActive) body.isActive = values.isActive;

  const translations = {};
  for (const l of LOCALE_CODES) {
    const before = (original.translations[l] && original.translations[l].name) || '';
    const now = values.names[l].trim();
    if (now === before) continue;
    if (now) translations[l] = { name: now };
    else if (l !== 'en') translations[l] = null;
  }
  if (Object.keys(translations).length > 0) body.translations = translations;
  return body;
}
