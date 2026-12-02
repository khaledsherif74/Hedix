export function getApiError(error) {
  if (!error) return null;
  const body = error.data && error.data.error;
  if (body) {
    const fieldErrors = {};
    if (Array.isArray(body.details)) {
      for (const d of body.details) {
        if (d && d.path && !(d.path in fieldErrors)) fieldErrors[d.path] = d.message;
      }
    }
    const reason = body.details && !Array.isArray(body.details) ? body.details.reason : undefined;
    return { code: body.code, message: body.message, status: error.status, fieldErrors, reason };
  }
  if (error.status === 'FETCH_ERROR') {
    return { code: 'NETWORK_ERROR', message: '', status: 0, fieldErrors: {} };
  }
  return { code: 'UNKNOWN', message: '', status: error.status || 0, fieldErrors: {} };
}

export function errorMessage(t, apiError) {
  if (!apiError) return '';
  return t(`errors.${apiError.code}`, { defaultValue: apiError.message || t('errors.UNKNOWN') });
}
