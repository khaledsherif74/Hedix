let inflight = null;

export function refreshSession() {
  if (!inflight) {
    inflight = fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'x-hedix-client': 'web' },
    })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        return res.ok && body && body.success ? body.data : null;
      })
      .catch(() => null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}
