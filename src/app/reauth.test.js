import { describe, expect, it, vi } from 'vitest';
import { isAuthRequest, withReauth } from './reauth';

const ok = { data: { success: true } };
const unauthorized = { error: { status: 401 } };

function setup({ results, refreshResult }) {
  const baseQuery = vi.fn();
  results.forEach((r) => baseQuery.mockResolvedValueOnce(r));
  const refresh = vi.fn().mockResolvedValue(refreshResult);
  const onRefreshed = vi.fn();
  const onLoggedOut = vi.fn();
  const wrapped = withReauth(baseQuery, { refresh, onRefreshed, onLoggedOut });
  return { baseQuery, refresh, onRefreshed, onLoggedOut, wrapped };
}

describe('withReauth', () => {
  it('passes successful responses through untouched', async () => {
    const { wrapped, refresh } = setup({ results: [ok], refreshResult: null });
    expect(await wrapped('/countries', {}, {})).toBe(ok);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes once on 401 and retries the original request', async () => {
    const session = { accessToken: 'new' };
    const { wrapped, baseQuery, refresh, onRefreshed } = setup({
      results: [unauthorized, ok],
      refreshResult: session,
    });
    const result = await wrapped({ url: '/countries' }, { id: 'api' }, {});
    expect(result).toBe(ok);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onRefreshed).toHaveBeenCalledWith({ id: 'api' }, session);
    expect(baseQuery).toHaveBeenCalledTimes(2);
  });

  it('logs out and does not retry when the refresh fails', async () => {
    const { wrapped, baseQuery, onLoggedOut } = setup({
      results: [unauthorized],
      refreshResult: null,
    });
    const result = await wrapped('/countries', {}, {});
    expect(result).toBe(unauthorized);
    expect(onLoggedOut).toHaveBeenCalledTimes(1);
    expect(baseQuery).toHaveBeenCalledTimes(1);
  });

  it('retries only once even if the retry is also 401', async () => {
    const { wrapped, baseQuery, refresh } = setup({
      results: [unauthorized, unauthorized],
      refreshResult: { accessToken: 'new' },
    });
    expect((await wrapped('/countries', {}, {})).error.status).toBe(401);
    expect(baseQuery).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('never tries to refresh for auth endpoints (a wrong password is a plain 401)', async () => {
    const { wrapped, refresh } = setup({
      results: [unauthorized],
      refreshResult: { accessToken: 'x' },
    });
    await wrapped({ url: '/auth/login', method: 'POST' }, {}, {});
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does not refresh on non-401 errors', async () => {
    const { wrapped, refresh } = setup({
      results: [{ error: { status: 403 } }],
      refreshResult: null,
    });
    await wrapped('/countries', {}, {});
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('isAuthRequest', () => {
  it('recognises login, refresh and logout by string or object args', () => {
    expect(isAuthRequest('/auth/login')).toBe(true);
    expect(isAuthRequest({ url: '/auth/refresh' })).toBe(true);
    expect(isAuthRequest({ url: '/auth/logout' })).toBe(true);
    expect(isAuthRequest({ url: '/auth/me' })).toBe(false);
    expect(isAuthRequest({ url: '/countries' })).toBe(false);
    expect(isAuthRequest(undefined)).toBe(false);
  });
});
