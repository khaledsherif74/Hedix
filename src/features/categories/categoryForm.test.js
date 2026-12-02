import { describe, expect, it } from 'vitest';
import {
  buildCategoryUpdate,
  categoryToValues,
  emptyCategory,
  toCategoryCreatePayload,
  validateCategory,
} from './categoryForm';

const api = {
  id: 'c1',
  parentId: null,
  sortOrder: 2,
  isActive: true,
  translations: { en: { name: 'Drinks' }, ar: { name: 'مشروبات' } },
};

describe('validateCategory', () => {
  it('needs the English name and a non-negative whole sort order', () => {
    expect(validateCategory({ ...emptyCategory, names: { en: 'Drinks', ar: '', tr: '' } })).toEqual(
      {},
    );
    expect(validateCategory(emptyCategory).en).toBeDefined();
    for (const sortOrder of ['', '-1', '1.5', 'x']) {
      expect(
        validateCategory({ ...emptyCategory, sortOrder, names: { en: 'A', ar: '', tr: '' } })
          .sortOrder,
      ).toBeDefined();
    }
  });
});

describe('payloads', () => {
  it('create sends only non-empty translations and null for no parent', () => {
    expect(
      toCategoryCreatePayload({
        parentId: '',
        sortOrder: '3',
        isActive: true,
        names: { en: ' Drinks ', ar: '', tr: 'İçecek' },
      }),
    ).toEqual({
      parentId: null,
      sortOrder: 3,
      isActive: true,
      translations: { en: { name: 'Drinks' }, tr: { name: 'İçecek' } },
    });
  });

  it('update sends nothing when nothing changed', () => {
    expect(buildCategoryUpdate(api, categoryToValues(api))).toEqual({});
  });

  it('update sends only the changed fields', () => {
    const values = { ...categoryToValues(api), sortOrder: '5', isActive: false };
    expect(buildCategoryUpdate(api, values)).toEqual({ sortOrder: 5, isActive: false });
  });

  it('clearing Arabic removes it (null), editing English renames it, adding Turkish adds it', () => {
    const values = {
      ...categoryToValues(api),
      names: { en: 'Beverages', ar: '', tr: 'İçecekler' },
    };
    expect(buildCategoryUpdate(api, values)).toEqual({
      translations: { en: { name: 'Beverages' }, ar: null, tr: { name: 'İçecekler' } },
    });
  });

  it('re-parenting works and moving to top level sends null', () => {
    expect(buildCategoryUpdate(api, { ...categoryToValues(api), parentId: 'p1' })).toEqual({
      parentId: 'p1',
    });
    const child = { ...api, parentId: 'p1' };
    expect(buildCategoryUpdate(child, { ...categoryToValues(child), parentId: '' })).toEqual({
      parentId: null,
    });
  });
});
