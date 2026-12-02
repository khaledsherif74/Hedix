import { describe, expect, it } from 'vitest';

describe('test environment', () => {
  it('lets Request accept an AbortController signal (React Router navigations need this)', () => {
    const controller = new AbortController();
    const request = new Request('http://localhost/admin', { signal: controller.signal });
    controller.abort();
    expect(request.signal.aborted).toBe(true);
  });

  it('is still a DOM environment', () => {
    expect(document.createElement('div')).toBeInstanceOf(HTMLElement);
  });
});
