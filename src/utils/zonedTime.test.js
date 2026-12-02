import { describe, expect, it } from 'vitest';
import { utcToZonedInput, zonedToUtc } from './zonedTime';
import { formatDateTime } from './format';

describe('zoned time', () => {
  it('reads a wall-clock time in the machine time zone', () => {
    // Cairo is UTC+2 in winter, Istanbul UTC+3, Beirut UTC+2 in winter
    expect(zonedToUtc('2026-12-01T14:30', 'Africa/Cairo').toISOString()).toBe(
      '2026-12-01T12:30:00.000Z',
    );
    expect(zonedToUtc('2026-12-01T14:30', 'Europe/Istanbul').toISOString()).toBe(
      '2026-12-01T11:30:00.000Z',
    );
    expect(zonedToUtc('2026-12-01T14:30', 'Asia/Beirut').toISOString()).toBe(
      '2026-12-01T12:30:00.000Z',
    );
  });

  it('handles daylight saving time (Beirut summer is UTC+3)', () => {
    expect(zonedToUtc('2026-07-01T09:00', 'Asia/Beirut').toISOString()).toBe(
      '2026-07-01T06:00:00.000Z',
    );
  });

  it('round-trips and refuses malformed input', () => {
    const d = new Date('2026-12-01T12:30:00Z');
    expect(utcToZonedInput(d, 'Africa/Cairo')).toBe('2026-12-01T14:30');
    expect(zonedToUtc(utcToZonedInput(d, 'Europe/Istanbul'), 'Europe/Istanbul').getTime()).toBe(
      d.getTime(),
    );
    expect(zonedToUtc('tomorrow', 'Africa/Cairo')).toBeNull();
  });

  it('formats a date in a given time zone', () => {
    expect(formatDateTime('2026-12-01T12:30:00Z', 'en', 'Africa/Cairo')).toMatch(/2:30\s?PM/);
    expect(formatDateTime('2026-12-01T12:30:00Z', 'en', 'Europe/Istanbul')).toMatch(/3:30\s?PM/);
  });
});
