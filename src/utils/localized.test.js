import { describe, expect, it } from 'vitest';
import {
  buildCategoryTree,
  categoryOptions,
  descendantIds,
  flattenTree,
  localized,
} from './localized';

const cat = (id, parentId, en, sortOrder = 0, extra = {}) => ({
  id,
  parentId,
  sortOrder,
  isActive: true,
  translations: { en: { name: en }, ...extra },
});
const categories = [
  cat('drinks', null, 'Drinks', 1),
  cat('water', 'drinks', 'Water', 0),
  cat('juice', 'drinks', 'Juice', 1, { ar: { name: 'عصير' } }),
  cat('snacks', null, 'Snacks', 0),
  cat('orphan', 'missing', 'Orphan', 5),
];

describe('localized', () => {
  it('uses the language, falls back to English, then to empty', () => {
    const t = { en: { name: 'Water', description: 'Still' }, ar: { name: 'ماء' } };
    expect(localized(t, 'ar')).toBe('ماء');
    expect(localized(t, 'tr')).toBe('Water');
    expect(localized(t, 'ar', 'description')).toBe('Still');
    expect(localized({}, 'en')).toBe('');
    expect(localized(undefined, 'en')).toBe('');
  });
});

describe('category tree', () => {
  it('nests children, orders by sortOrder then English name, and treats missing parents as roots', () => {
    const tree = buildCategoryTree(categories);
    expect(tree.map((n) => n.id)).toEqual(['snacks', 'drinks', 'orphan']);
    expect(tree[1].children.map((n) => n.id)).toEqual(['water', 'juice']);
  });

  it('flattens depth-first with depth', () => {
    expect(
      flattenTree(buildCategoryTree(categories)).map(
        ({ category, depth }) => `${depth}:${category.id}`,
      ),
    ).toEqual(['0:snacks', '0:drinks', '1:water', '1:juice', '0:orphan']);
  });

  it('finds all descendants', () => {
    expect([...descendantIds(buildCategoryTree(categories), 'drinks')].sort()).toEqual([
      'juice',
      'water',
    ]);
    expect(descendantIds(buildCategoryTree(categories), 'snacks').size).toBe(0);
    expect(descendantIds(buildCategoryTree(categories), 'nope').size).toBe(0);
  });

  it('picker options are indented, localized, and exclude a category with its descendants', () => {
    const options = categoryOptions(categories, 'ar');
    expect(options.map((o) => o.label)).toEqual([
      'Snacks',
      'Drinks',
      '– Water',
      '– عصير',
      'Orphan',
    ]);
    const withoutDrinks = categoryOptions(categories, 'en', 'drinks');
    expect(withoutDrinks.map((o) => o.value)).toEqual(['snacks', 'orphan']);
  });
});
