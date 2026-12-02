import { describe, expect, it } from 'vitest';
import { buildAuditParams, diffFields, prettyJson, shortId } from './auditForm';

describe('buildAuditParams', () => {
  it('includes paging only when no filters are set', () => {
    expect(buildAuditParams({ page: 2 })).toEqual({ page: 2, pageSize: 20 });
  });
  it('adds trimmed filters and omits blanks', () => {
    expect(
      buildAuditParams({
        page: 1,
        entityType: 'user',
        action: ' user.create ',
        countryId: '',
        from: '',
        to: '',
      }),
    ).toEqual({ page: 1, pageSize: 20, entityType: 'user', action: 'user.create' });
  });
  it('turns dates into inclusive ISO bounds', () => {
    const params = buildAuditParams({ page: 1, from: '2026-11-01', to: '2026-11-02' });
    expect(new Date(params.from).getTime()).toBeLessThan(new Date(params.to).getTime());
    expect(new Date(params.to).getTime() - new Date(params.from).getTime()).toBe(2 * 86400000 - 1);
  });
});

describe('diffFields', () => {
  it('lists only changed top-level keys', () => {
    expect(
      diffFields({ name: 'A', isActive: true }, { name: 'B', isActive: true, city: 'x' }),
    ).toEqual([
      { key: 'city', before: undefined, after: 'x' },
      { key: 'name', before: 'A', after: 'B' },
    ]);
  });
  it('handles missing before or after (create and delete)', () => {
    expect(diffFields(null, { a: 1 })).toEqual([{ key: 'a', before: undefined, after: 1 }]);
    expect(diffFields({ a: 1 }, null)).toEqual([{ key: 'a', before: 1, after: undefined }]);
    expect(diffFields(null, null)).toEqual([]);
  });
  it('compares nested values by content', () => {
    expect(diffFields({ s: [{ a: 1 }] }, { s: [{ a: 1 }] })).toEqual([]);
  });
});

describe('small helpers', () => {
  it('shortId and prettyJson', () => {
    expect(shortId('12345678-aaaa')).toBe('12345678');
    expect(shortId(null)).toBe('');
    expect(prettyJson(null)).toBe('');
    expect(prettyJson({ a: 1 })).toBe('{\n  "a": 1\n}');
  });
});
