import { describe, expect, it, vi } from 'vitest';
import reducer, {
  bootstrapSession,
  canUseRefillApp,
  hasAdminAccess,
  loggedOut,
  sessionStarted,
} from './authSlice';

vi.mock('../../app/session', () => ({ refreshSession: vi.fn() }));
import { refreshSession } from '../../app/session';

const session = { accessToken: 'tok', user: { id: 'u1', permissions: ['countries:read'] } };

describe('authSlice', () => {
  it('starts in loading with no token', () => {
    expect(reducer(undefined, { type: '@@init' })).toEqual({
      status: 'loading',
      accessToken: null,
      user: null,
    });
  });

  it('sessionStarted stores token and user in memory state', () => {
    const state = reducer(undefined, sessionStarted(session));
    expect(state).toEqual({ status: 'authenticated', accessToken: 'tok', user: session.user });
  });

  it('loggedOut clears everything', () => {
    const state = reducer(reducer(undefined, sessionStarted(session)), loggedOut());
    expect(state).toEqual({ status: 'anonymous', accessToken: null, user: null });
  });

  it('never writes the token to web storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    reducer(undefined, sessionStarted(session));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('bootstrapSession', () => {
  it('starts the session when the refresh cookie is valid', async () => {
    refreshSession.mockResolvedValue(session);
    const dispatch = vi.fn();
    await bootstrapSession()(dispatch);
    expect(dispatch).toHaveBeenCalledWith(sessionStarted(session));
  });

  it('marks the user anonymous when refresh fails', async () => {
    refreshSession.mockResolvedValue(null);
    const dispatch = vi.fn();
    await bootstrapSession()(dispatch);
    expect(dispatch).toHaveBeenCalledWith(loggedOut());
  });
});

describe('hasAdminAccess', () => {
  it('needs at least one permission (Refill Staff have none)', () => {
    expect(hasAdminAccess({ permissions: ['countries:read'] })).toBe(true);
    expect(hasAdminAccess({ permissions: [] })).toBe(false);
    expect(hasAdminAccess(null)).toBe(false);
  });

  it('refill:operate alone is the staff app, not admin access', () => {
    expect(hasAdminAccess({ permissions: ['refill:operate'] })).toBe(false);
    expect(hasAdminAccess({ permissions: ['refill:operate', 'machines:read'] })).toBe(true);
    expect(canUseRefillApp({ permissions: ['refill:operate'] })).toBe(true);
    expect(canUseRefillApp({ permissions: ['machines:read'] })).toBe(false);
    expect(canUseRefillApp(null)).toBe(false);
  });
});
