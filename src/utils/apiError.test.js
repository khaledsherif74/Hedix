import { describe, expect, it } from 'vitest';
import { errorMessage, getApiError } from './apiError';

describe('getApiError', () => {
  it('reads code, message and field errors from the API envelope', () => {
    const err = getApiError({
      status: 422,
      data: {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: [
            { in: 'body', path: 'code', message: 'bad code' },
            { in: 'body', path: 'code', message: 'second message ignored' },
            { in: 'body', path: 'currencies.0.currencyCode', message: 'bad currency' },
          ],
        },
      },
    });
    expect(err).toMatchObject({ code: 'VALIDATION_ERROR', status: 422 });
    expect(err.fieldErrors).toEqual({
      code: 'bad code',
      'currencies.0.currencyCode': 'bad currency',
    });
  });

  it('reads the business reason of a conflict (checkout SOLD_OUT and friends)', () => {
    const err = getApiError({
      status: 409,
      data: { error: { code: 'CONFLICT', message: 'sold out', details: { reason: 'SOLD_OUT' } } },
    });
    expect(err).toMatchObject({ code: 'CONFLICT', status: 409, reason: 'SOLD_OUT' });
    expect(err.fieldErrors).toEqual({});
  });

  it('maps fetch failures to NETWORK_ERROR', () => {
    expect(getApiError({ status: 'FETCH_ERROR', error: 'x' }).code).toBe('NETWORK_ERROR');
  });

  it('falls back to UNKNOWN and handles missing errors', () => {
    expect(getApiError({ status: 500, data: 'oops' }).code).toBe('UNKNOWN');
    expect(getApiError(undefined)).toBeNull();
  });
});

describe('errorMessage', () => {
  const t = (key, opts) => (key === 'errors.CONFLICT' ? 'translated conflict' : opts.defaultValue);
  it('prefers the translation for the code, then the server message', () => {
    expect(errorMessage(t, { code: 'CONFLICT', message: 'server' })).toBe('translated conflict');
    expect(errorMessage(t, { code: 'WEIRD', message: 'server text' })).toBe('server text');
  });
});
