/**
 * @jest-environment jsdom
 */

import { authClient } from '../client';
import { tokenManager } from '../tokenManager';

jest.mock('../tokenManager', () => ({
  tokenManager: {
    storeTokenData: jest.fn(),
    clearTokens: jest.fn(),
    getValidToken: jest.fn(),
  },
}));

describe('authClient token exchange', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('stores tokens when the auth route returns access credentials', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        accessToken: 'new-access',
        expiresIn: 3600,
        hasRefreshSession: true,
      }),
    });

    const callback = jest.fn();
    authClient.authCallback = callback;

    await authClient.exchangeCodeForTokens('auth-code');

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/auth/token',
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
    expect(tokenManager.storeTokenData).toHaveBeenCalledWith('new-access', 3600, {
      hasRefreshSession: true,
    });
    expect(callback).toHaveBeenCalledWith();
  });

  test('reports exchange failures through the auth callback', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({}),
    });

    const callback = jest.fn();
    authClient.authCallback = callback;

    await authClient.exchangeCodeForTokens('bad-code');

    expect(tokenManager.storeTokenData).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalledWith(expect.any(Error));
  });

  test('signOut clears stored user data', async () => {
    localStorage.setItem('user-data', JSON.stringify({ email: 'jane@example.com' }));

    await authClient.signOut();

    expect(tokenManager.clearTokens).toHaveBeenCalled();
    expect(localStorage.getItem('user-data')).toBeNull();
  });
});