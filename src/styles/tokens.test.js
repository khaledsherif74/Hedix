import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from '../../tailwind.config.js';

const css = readFileSync(resolve(__dirname, 'index.css'), 'utf8');
const rootBlock = css.match(/:root\s*{([^}]*)}/)[1];
const defined = new Set(
  [...rootBlock.matchAll(/--c-([a-z0-9-]+):\s*\d+ \d+ \d+;/g)].map((m) => m[1]),
);
const used = [...JSON.stringify(config.theme.extend.colors).matchAll(/--c-([a-z0-9-]+)\)/g)].map(
  (m) => m[1],
);

describe('design tokens', () => {
  it('defines every colour the Tailwind config uses', () => {
    expect(used.length).toBeGreaterThan(10);
    for (const name of used) expect(defined.has(name), `--c-${name}`).toBe(true);
  });

  it('is light only: no dark theme leftovers', () => {
    expect(css).not.toMatch(/\.dark/);
    expect(config.darkMode).toBeUndefined();
  });

  it('uses Manrope and DM Mono with an Arabic fallback', () => {
    expect(config.theme.extend.fontFamily.sans).toEqual(
      expect.arrayContaining(['Manrope', '"Noto Sans Arabic"']),
    );
    expect(config.theme.extend.fontFamily.mono[0]).toBe('"DM Mono"');
  });
});
