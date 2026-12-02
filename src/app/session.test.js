import { afterEach, describe, expect, it, vi } from 'vitest';
import { refreshSession } from './session';

const response = (ok, body) => ({ ok, json: () => Promise.resolve(body) });

afterEach(() => vi.unstubAllGlobals());

describe('refreshSession', () => {
  it('shares one in-flight request between concurrent callers (no double rotation)', async () => {
    let resolve;
    const fetchMock = vi.fn(() => new Promise((r) => (resolve = r)));
    vi.stubGlobal('fetch', fetchMock);

    const a = refreshSession();
    const b = refreshSession();
    resolve(response(true, { success: true, data: { accessToken: 't' } }));

    expect(await a).toEqual({ accessToken: 't' });
    expect(await b).toEqual({ accessToken: 't' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends the cookie and the client header to the refresh endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(true, { success: true, data: {} }));
    vi.stubGlobal('fetch', fetchMock);
    await refreshSession();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/auth/refresh');
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'include',
      headers: { 'x-hedix-client': 'web' },
    });
  });

  it('returns null on 401, bad JSON and network errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(false, { success: false })));
    expect(await refreshSession()).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.reject(new Error('x')) }),
    );
    expect(await refreshSession()).toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')));
    expect(await refreshSession()).toBeNull();
  });

  it('allows a new request after the previous one finished', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(true, { success: true, data: { n: 1 } }));
    vi.stubGlobal('fetch', fetchMock);
    await refreshSession();
    await refreshSession();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
