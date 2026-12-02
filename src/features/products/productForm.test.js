import { describe, expect, it } from 'vitest';
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  attributesLabel,
  attributesToText,
  buildProductUpdate,
  buildTranslationsUpdate,
  buildVariantUpdate,
  emptyProduct,
  parseAttributes,
  productToDetails,
  toProductCreatePayload,
  toVariantCreatePayload,
  translationsToValues,
  validateImageFile,
  validateProductCreate,
  validateTranslations,
  validateVariant,
  variantToValues,
} from './productForm';

describe('parseAttributes', () => {
  it('parses key=value and key: value lines, trims, skips blanks', () => {
    expect(parseAttributes('size=500ml\n\n pack : 6 \n')).toEqual({
      value: { size: '500ml', pack: '6' },
    });
    expect(parseAttributes('')).toEqual({ value: {} });
  });
  it('rejects malformed lines, duplicate keys, too long parts and more than 10 attributes', () => {
    for (const bad of ['size', '=x', 'size=', `${'k'.repeat(41)}=v`, `k=${'v'.repeat(101)}`]) {
      expect(parseAttributes(bad).error).toMatch(/attributesFormat/);
    }
    expect(parseAttributes('a=1\na=2').error).toMatch(/attributesDuplicate/);
    const eleven = Array.from({ length: 11 }, (_, i) => `k${i}=v`).join('\n');
    expect(parseAttributes(eleven).error).toMatch(/attributesTooMany/);
  });
  it('round-trips and labels', () => {
    expect(parseAttributes(attributesToText({ size: '500ml', pack: 6 })).value).toEqual({
      size: '500ml',
      pack: '6',
    });
    expect(attributesLabel({ size: '500ml', pack: '6' })).toBe('500ml / 6');
    expect(attributesLabel(undefined)).toBe('');
  });
});

describe('create product', () => {
  const valid = { ...emptyProduct, name: 'Water', sku: 'wat-500', attributesText: 'size=500ml' };
  it('validates name, SKU format and attributes', () => {
    expect(validateProductCreate(valid)).toEqual({});
    expect(Object.keys(validateProductCreate(emptyProduct)).sort()).toEqual(['name', 'sku']);
    expect(validateProductCreate({ ...valid, sku: 'bad sku' }).sku).toBeDefined();
    expect(validateProductCreate({ ...valid, attributesText: 'oops' }).attributes).toBeDefined();
  });
  it('builds the API payload with an upper-case SKU and null for blanks', () => {
    expect(toProductCreatePayload({ ...valid, description: ' ', brand: ' Acme ' })).toEqual({
      categoryId: null,
      brand: 'Acme',
      translations: { en: { name: 'Water', description: null } },
      variants: [{ sku: 'WAT-500', attributes: { size: '500ml' } }],
    });
  });
});

describe('translations', () => {
  const original = {
    en: { name: 'Water', description: 'Still' },
    ar: { name: 'ماء', description: null },
  };
  it('fills missing languages with empty strings', () => {
    expect(translationsToValues(original).tr).toEqual({ name: '', description: '' });
    expect(translationsToValues(undefined).en).toEqual({ name: '', description: '' });
  });
  it('English is required', () => {
    expect(
      validateTranslations({
        ...translationsToValues(original),
        en: { name: ' ', description: '' },
      }).en,
    ).toBeDefined();
    expect(validateTranslations(translationsToValues(original))).toEqual({});
  });
  it('sends nothing when unchanged', () => {
    expect(buildTranslationsUpdate(original, translationsToValues(original))).toBeUndefined();
  });
  it('sends changed languages only; clearing ar/tr removes it with null; English can only be edited', () => {
    const values = translationsToValues(original);
    values.en = { name: 'Mineral water', description: '' };
    values.ar = { name: '', description: '' };
    values.tr = { name: 'Su', description: 'Sade' };
    expect(buildTranslationsUpdate(original, values)).toEqual({
      en: { name: 'Mineral water', description: null },
      ar: null,
      tr: { name: 'Su', description: 'Sade' },
    });
    const clearEn = translationsToValues(original);
    clearEn.en = { name: '', description: '' };
    expect(buildTranslationsUpdate(original, clearEn)).toBeUndefined();
  });
});

describe('product details update', () => {
  const product = { categoryId: null, brand: null, status: 'DRAFT' };
  it('sends only what changed', () => {
    expect(buildProductUpdate(product, productToDetails(product))).toEqual({});
    expect(
      buildProductUpdate(product, { categoryId: 'c1', brand: ' Acme ', status: 'ACTIVE' }),
    ).toEqual({
      categoryId: 'c1',
      brand: 'Acme',
      status: 'ACTIVE',
    });
    expect(
      buildProductUpdate(
        { ...product, categoryId: 'c1' },
        { categoryId: '', brand: '', status: 'DRAFT' },
      ),
    ).toEqual({ categoryId: null });
  });
});

describe('variants', () => {
  const variant = {
    id: 'v1',
    sku: 'WAT-500',
    attributes: { size: '500ml' },
    isActive: true,
    sortOrder: 0,
  };
  it('validates SKU on create only, plus attributes and sort order', () => {
    expect(
      validateVariant(
        { sku: 'ok-1', attributesText: '', isActive: true, sortOrder: '0' },
        { isNew: true },
      ),
    ).toEqual({});
    expect(
      validateVariant(
        { sku: '', attributesText: '', isActive: true, sortOrder: '0' },
        { isNew: true },
      ).sku,
    ).toBeDefined();
    expect(
      validateVariant(
        { sku: '', attributesText: '', isActive: true, sortOrder: '0' },
        { isNew: false },
      ),
    ).toEqual({});
    expect(
      validateVariant(
        { sku: 'x1', attributesText: '', isActive: true, sortOrder: '-1' },
        { isNew: true },
      ).sortOrder,
    ).toBeDefined();
  });
  it('create payload upper-cases the SKU', () => {
    expect(
      toVariantCreatePayload({
        sku: 'abc-1',
        attributesText: 'a=b',
        isActive: false,
        sortOrder: '2',
      }),
    ).toEqual({
      sku: 'ABC-1',
      attributes: { a: 'b' },
      isActive: false,
      sortOrder: 2,
    });
  });
  it('update never contains the SKU and only the changed fields', () => {
    expect(buildVariantUpdate(variant, variantToValues(variant))).toEqual({});
    const body = buildVariantUpdate(variant, {
      ...variantToValues(variant),
      sku: 'HACK',
      isActive: false,
      attributesText: 'size=1L',
    });
    expect(body).toEqual({ attributes: { size: '1L' }, isActive: false });
    expect(body).not.toHaveProperty('sku');
  });
});

describe('validateImageFile', () => {
  const file = (type, size) => ({ type, size });
  it('accepts JPEG, PNG and WebP up to 2 MB', () => {
    for (const type of IMAGE_TYPES) expect(validateImageFile(file(type, 1000))).toBeNull();
    expect(validateImageFile(file('image/png', MAX_IMAGE_BYTES))).toBeNull();
  });
  it('rejects missing files, other types (SVG, GIF, PDF) and oversize files', () => {
    expect(validateImageFile(undefined)).toMatch(/file/);
    for (const type of ['image/svg+xml', 'image/gif', 'application/pdf', ''])
      expect(validateImageFile(file(type, 10))).toMatch(/type/);
    expect(validateImageFile(file('image/png', MAX_IMAGE_BYTES + 1))).toMatch(/size/);
  });
});
