import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '..');
const PHYSICAL =
  /\b(ml|mr|pl|pr)-[\d[]|\b(left|right)-[\d[]|\btext-(left|right)\b|\bborder-(l|r)(-|\b)|\brounded-(l|r|tl|tr|bl|br)(-|\b)|\bspace-x-|\bfloat-(left|right)\b/;

const ALLOWED = new Set(['features/refillApp/components/QrScanner.jsx']);

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(jsx|js)$/.test(name) && !/\.test\./.test(name) ? [full] : [];
  });
}

describe('RTL safety', () => {
  it('uses no physical left/right classes outside the allow-list', () => {
    const bad = sourceFiles(SRC)
      .map((f) => relative(SRC, f).split(sep).join('/'))
      .filter((rel) => !ALLOWED.has(rel))
      .filter((rel) => PHYSICAL.test(readFileSync(join(SRC, rel), 'utf8')));
    expect(bad).toEqual([]);
  });
});
