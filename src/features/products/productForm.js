import { LOCALE_CODES } from '../../i18n';

const SKU = /^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$/;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PRODUCT_STATUSES = ['DRAFT', 'ACTIVE', 'ARCHIVED'];

export function parseAttributes(text) {
  const value = {};
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const i = line.search(/[=:]/);
    const key = i > 0 ? line.slice(0, i).trim() : '';
    const val = i > 0 ? line.slice(i + 1).trim() : '';
    if (!key || !val || key.length > 40 || val.length > 100)
      return { error: 'products.errors.attributesFormat' };
    if (key in value) return { error: 'products.errors.attributesDuplicate' };
    value[key] = val;
  }
  if (Object.keys(value).length > 10) return { error: 'products.errors.attributesTooMany' };
  return { value };
}

export const attributesToText = (attributes) =>
  Object.entries(attributes || {})
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

export const attributesLabel = (attributes) => Object.values(attributes || {}).join(' / ');

export const emptyTranslations = () =>
  Object.fromEntries(LOCALE_CODES.map((l) => [l, { name: '', description: '' }]));

export function translationsToValues(translations) {
  const out = emptyTranslations();
  for (const l of LOCALE_CODES) {
    const t = translations && translations[l];
    if (t) out[l] = { name: t.name || '', description: t.description || '' };
  }
  return out;
}

export function validateTranslations(values) {
  return values.en.name.trim() ? {} : { en: 'products.errors.nameRequired' };
}

export function buildTranslationsUpdate(original, values) {
  const before = translationsToValues(original);
  const out = {};
  for (const l of LOCALE_CODES) {
    const name = values[l].name.trim();
    const description = values[l].description.trim();
    if (name === before[l].name && description === before[l].description) continue;
    if (name) out[l] = { name, description: description || null };
    else if (l !== 'en' && before[l].name) out[l] = null;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export const emptyProduct = {
  categoryId: '',
  brand: '',
  name: '',
  description: '',
  sku: '',
  attributesText: '',
};

export function validateProductCreate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'products.errors.nameRequired';
  if (!SKU.test(values.sku.trim())) errors.sku = 'products.errors.skuFormat';
  const attrs = parseAttributes(values.attributesText);
  if (attrs.error) errors.attributes = attrs.error;
  return errors;
}

export function toProductCreatePayload(values) {
  return {
    categoryId: values.categoryId || null,
    brand: values.brand.trim() || null,
    translations: {
      en: { name: values.name.trim(), description: values.description.trim() || null },
    },
    variants: [
      {
        sku: values.sku.trim().toUpperCase(),
        attributes: parseAttributes(values.attributesText).value,
      },
    ],
  };
}

export const productToDetails = (p) => ({
  categoryId: p.categoryId || '',
  brand: p.brand || '',
  status: p.status,
});

export function buildProductUpdate(original, values) {
  const body = {};
  if ((values.categoryId || null) !== original.categoryId)
    body.categoryId = values.categoryId || null;
  if ((values.brand.trim() || null) !== original.brand) body.brand = values.brand.trim() || null;
  if (values.status !== original.status) body.status = values.status;
  return body;
}

export const emptyVariant = { sku: '', attributesText: '', isActive: true, sortOrder: '0' };

export const variantToValues = (v) => ({
  sku: v.sku,
  attributesText: attributesToText(v.attributes),
  isActive: v.isActive,
  sortOrder: String(v.sortOrder),
});

export function validateVariant(values, { isNew }) {
  const errors = {};
  if (isNew && !SKU.test(values.sku.trim())) errors.sku = 'products.errors.skuFormat';
  const attrs = parseAttributes(values.attributesText);
  if (attrs.error) errors.attributes = attrs.error;
  const order = Number(values.sortOrder);
  if (values.sortOrder === '' || !Number.isInteger(order) || order < 0)
    errors.sortOrder = 'products.errors.sortOrder';
  return errors;
}

export const toVariantCreatePayload = (values) => ({
  sku: values.sku.trim().toUpperCase(),
  attributes: parseAttributes(values.attributesText).value,
  isActive: values.isActive,
  sortOrder: Number(values.sortOrder),
});

export function buildVariantUpdate(original, values) {
  const body = {};
  const attributes = parseAttributes(values.attributesText).value;
  if (JSON.stringify(attributes) !== JSON.stringify(original.attributes || {}))
    body.attributes = attributes;
  if (values.isActive !== original.isActive) body.isActive = values.isActive;
  if (Number(values.sortOrder) !== original.sortOrder) body.sortOrder = Number(values.sortOrder);
  return body;
}

export function validateImageFile(file) {
  if (!file) return 'products.images.errors.file';
  if (!IMAGE_TYPES.includes(file.type)) return 'products.images.errors.type';
  if (file.size > MAX_IMAGE_BYTES) return 'products.images.errors.size';
  return null;
}
