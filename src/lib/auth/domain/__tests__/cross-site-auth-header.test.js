/**
 * @jest-environment jsdom
 *
 * The app's own auth calls must send `x-sshf-auth-request: 1` so the route
 * handlers can keep serving them after they reject form posts. These tests
 * fail until that header is sent on every call that clears or sets the
 * refresh cookie.
 */

import { authClient } from '../client';
import { tokenManager } from '../tokenManager';

const AUTH_HEADER = 'x-sshf-auth-request';

function headerValue(headers, name) {
  if (!headers) {
    return undefined;
  }
  if (typeof headers.get === 'function') {
    return headers.get(name);
  }
  const match = Object.keys(headers).find((key) => key.toLowerCase() === name);
  return match ? headers[match] : undefined;
}

describe('same-origin auth requests identify themselves', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    tokenManager.stopPeriodicRefresh();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    tokenManager.stopPeriodicRefresh();
    global.fetch = originalFetch;
  });

  test('sign-out posts the custom header when clearing the refresh cookie', async () => {
    global.fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
    tokenManager.storeTokenData('placeholder-access-token', 3600, { hasRefreshSession: true });

    await tokenManager.revokeRefreshSession();

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      })
    );
    const [, init] = global.fetch.mock.calls[0];
    expect(headerValue(init.headers, AUTH_HEADER)).toBe('1');
  });

  test('silent refresh posts the custom header', async () => {
    tokenManager.storeTokenData('placeholder-access-token', 1, { hasRefreshSession: true });
    localStorage.setItem('google-token-expiry', String(Date.now() - 1000));
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        accessToken: 'placeholder-access-token',
        expiresIn: 3600,
      }),
    });

    await tokenManager.refreshToken();

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/auth/refresh',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      })
    );
    const [, init] = global.fetch.mock.calls[0];
    expect(headerValue(init.headers, AUTH_HEADER)).toBe('1');
  });

  test('authorization-code exchange posts the custom header', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        accessToken: 'placeholder-access-token',
        expiresIn: 3600,
        hasRefreshSession: true,
      }),
    });

    await authClient.exchangeCodeForTokens('placeholder-authorization-code');

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/auth/token',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      })
    );
    const [, init] = global.fetch.mock.calls[0];
    expect(headerValue(init.headers, AUTH_HEADER)).toBe('1');
    expect(init.body).toContain('placeholder-authorization-code');
  });
});
