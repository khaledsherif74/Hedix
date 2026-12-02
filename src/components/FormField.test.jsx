import { describe, expect, it } from 'vitest';
import { inputClass, pillSelectClass, searchInputClass } from './FormField';

describe('field classes', () => {
  it('search input is a full-width pill', () => {
    expect(searchInputClass).toContain('rounded-full');
    expect(searchInputClass).toContain('w-full');
  });

  it('filter select is a pill that does not stretch', () => {
    expect(pillSelectClass).toContain('rounded-full');
    expect(pillSelectClass).not.toMatch(/\bw-full\b/);
  });

  it('form inputs stay 12px and full width', () => {
    expect(inputClass).toContain('rounded-md');
    expect(inputClass).toContain('w-full');
  });
});
