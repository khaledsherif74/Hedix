import { describe, expect, it } from 'vitest';
import { isDirty, parseSetting, settingKind, toDraft } from './settingsForm';

const grace = { key: 'reservation.grace_minutes', default: 15, value: 15 };
const topup = { key: 'wallet.topup_enabled', default: false, value: false };

describe('settings form', () => {
  it('picks the editor from the default value type', () => {
    expect(settingKind(grace)).toBe('number');
    expect(settingKind(topup)).toBe('boolean');
  });
  it('creates drafts matching the editor', () => {
    expect(toDraft(grace)).toBe('15');
    expect(toDraft(topup)).toBe(false);
  });
  it('parses integers and rejects blanks and decimals', () => {
    expect(parseSetting(grace, ' 20 ')).toEqual({ value: 20 });
    expect(parseSetting(grace, '')).toHaveProperty('error');
    expect(parseSetting(grace, '1.5')).toHaveProperty('error');
    expect(parseSetting(grace, 'abc')).toHaveProperty('error');
    expect(parseSetting(topup, true)).toEqual({ value: true });
  });
  it('detects unsaved changes', () => {
    expect(isDirty(grace, '15')).toBe(false);
    expect(isDirty(grace, '20')).toBe(true);
    expect(isDirty(topup, false)).toBe(false);
    expect(isDirty(topup, true)).toBe(true);
  });
});
