const AUTH_URLS = ['/auth/login', '/auth/refresh', '/auth/logout'];

export function isAuthRequest(args) {
  const url = typeof args === 'string' ? args : args && args.url;
  return AUTH_URLS.some((u) => typeof url === 'string' && url.startsWith(u));
}

export function withReauth(baseQuery, { refresh, onRefreshed, onLoggedOut }) {
  return async (args, api, extra) => {
    let result = await baseQuery(args, api, extra);
    if (result.error && result.error.status === 401 && !isAuthRequest(args)) {
      const session = await refresh();
      if (session) {
        onRefreshed(api, session);
        result = await baseQuery(args, api, extra);
      } else {
        onLoggedOut(api);
      }
    }
    return result;
  };
}
