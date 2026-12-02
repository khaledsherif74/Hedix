import { beforeEach, describe, expect, it } from 'vitest';
import { clearLastKnown, loadLastKnown, saveLastKnown } from './lastKnown';

const session = {
  id: 's1',
  code: 'RFL-000001',
  slots: [{ id: 'a' }],
  scans: [{ id: 'x' }, { id: 'y' }],
};

beforeEach(() => localStorage.clear());

describe('lastKnown', () => {
  it('returns what was saved, for the same user and session, without the scan log', () => {
    saveLastKnown('u1', session);
    const got = loadLastKnown('u1', 's1');
    expect(got.session.slots).toEqual([{ id: 'a' }]);
    expect(got.session.scans).toEqual([]);
    expect(Date.parse(got.savedAt)).not.toBeNaN();
  });
  it("never returns another user's or another session's screen", () => {
    saveLastKnown('u1', session);
    expect(loadLastKnown('u2', 's1')).toBeNull();
    expect(loadLastKnown('u1', 's2')).toBeNull();
  });
  it('keeps only the latest one and clears on request', () => {
    saveLastKnown('u1', session);
    saveLastKnown('u1', { ...session, id: 's2' });
    expect(loadLastKnown('u1', 's1')).toBeNull();
    expect(loadLastKnown('u1', 's2')).not.toBeNull();
    clearLastKnown();
    expect(loadLastKnown('u1', 's2')).toBeNull();
  });
  it('survives corrupt storage', () => {
    localStorage.setItem('hedix.refill.lastKnown.v1', '{not json');
    expect(loadLastKnown('u1', 's1')).toBeNull();
  });
});
