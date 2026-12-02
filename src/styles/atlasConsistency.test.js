import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '..');

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.jsx$/.test(name) && !/\.test\./.test(name) ? [full] : [];
  });
}

const files = sourceFiles(join(SRC, 'features'));
const offenders = (predicate, list = files) =>
  list.flatMap((file) => {
    const text = readFileSync(file, 'utf8');
    return predicate(text) ? [relative(SRC, file)] : [];
  });

const classStrings = (text) =>
  [...text.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)].map((m) => m[1] || m[2]);

describe('Atlas consistency (features)', () => {
  it('has screens to check', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('filter selects use the pill style, not the plain input style', () => {
    expect(offenders((t) => t.includes('${inputClass} w-auto'))).toEqual([]);
  });

  it('filter selects use pillSelectClass (searchInputClass is full width and wins over w-auto)', () => {
    expect(offenders((t) => t.includes('${searchInputClass} w-auto'))).toEqual([]);
  });

  it('search inputs use searchInputClass', () => {
    expect(offenders((t) => t.includes('${inputClass} ps-9'))).toEqual([]);
  });

  it('page titles use the Atlas heading, not text-xl/lg semibold', () => {
    expect(offenders((t) => /<h1 className="text-(xl|lg) font-semibold/.test(t))).toEqual([]);
  });

  it('tab lists come from the shared Tabs component', () => {
    expect(offenders((t) => t.includes('role="tablist"'))).toEqual([]);
  });

  // Phase 10e: the shopper storefront has its own flat, bordered style (store-theme); Atlas is admin.
  it('cards that draw a border and white surface also carry the Atlas shadow', () => {
    expect(
      offenders(
        (t) =>
          classStrings(t).some(
            (c) =>
              /border-line/.test(c) &&
              /\bbg-surface\b/.test(c) &&
              /\bp-\d/.test(c) &&
              /\brounded(?!-full)/.test(c) &&
              !/shadow/.test(c) &&
              !/\bborder-dashed\b/.test(c),
          ),
        files.filter((f) => !/[\\/]storefront[\\/]/.test(f)),
      ),
    ).toEqual([]);
  });
});
