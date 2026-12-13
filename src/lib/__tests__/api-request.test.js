jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn() },
}));

const tokenManagerMocks = {
  getValidToken: jest.fn(async () => 'access-token'),
  hasRefreshSession: jest.fn(() => false),
  refreshToken: jest.fn(),
  clearTokens: jest.fn(),
};

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: tokenManagerMocks,
}));

describe('ApiClient request()', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = global.fetch;
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    jest.clearAllMocks();
    tokenManagerMocks.getValidToken.mockResolvedValue('access-token');
    tokenManagerMocks.hasRefreshSession.mockReturnValue(false);
    tokenManagerMocks.refreshToken.mockResolvedValue(null);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.resetModules();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = originalFetch;
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
  });

  function loadApi() {
    let api;
    jest.isolateModules(() => {
      api = require('@/lib/api').api;
    });
    return api;
  }

  test('refreshes the token and retries once after a 401 when a refresh session exists', async () => {
    const okBody = { ok: true };
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'expired' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => okBody,
      });

    tokenManagerMocks.hasRefreshSession.mockReturnValue(true);
    tokenManagerMocks.refreshToken.mockResolvedValue('refreshed-token');

    const api = loadApi();
    const response = await api.request('/veterans/vet-1');

    expect(tokenManagerMocks.refreshToken).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    const retryHeaders = global.fetch.mock.calls[1][1].headers;
    expect(retryHeaders.Authorization).toBe('Bearer refreshed-token');
    expect(response.ok).toBe(true);
    expect(tokenManagerMocks.clearTokens).not.toHaveBeenCalled();
  });

  test('clears the session when refresh fails after a 401', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'expired' }),
    });

    tokenManagerMocks.hasRefreshSession.mockReturnValue(true);
    tokenManagerMocks.refreshToken.mockResolvedValue(null);

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toBeTruthy();
    expect(tokenManagerMocks.clearTokens).toHaveBeenCalled();
  });

  test('clears the session on 401 when there is no refresh session', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'unauthorized' }),
    });

    tokenManagerMocks.hasRefreshSession.mockReturnValue(false);

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toBeTruthy();
    expect(tokenManagerMocks.refreshToken).not.toHaveBeenCalled();
    expect(tokenManagerMocks.clearTokens).toHaveBeenCalled();
  });

  test('does not clear the session when the retried request returns 403', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ message: 'Forbidden' }),
      });

    tokenManagerMocks.hasRefreshSession.mockReturnValue(true);
    tokenManagerMocks.refreshToken.mockResolvedValue('refreshed-token');

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toMatchObject({ status: 403 });
    expect(tokenManagerMocks.clearTokens).not.toHaveBeenCalled();
  });

  test('does not clear the session when the retried request returns 500', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ message: 'Internal server error' }),
      });

    tokenManagerMocks.hasRefreshSession.mockReturnValue(true);
    tokenManagerMocks.refreshToken.mockResolvedValue('refreshed-token');

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toMatchObject({ status: 500 });
    expect(tokenManagerMocks.clearTokens).not.toHaveBeenCalled();
  });

  test('clears the session when the retried request still returns 401', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Unauthorized' }),
      });

    tokenManagerMocks.hasRefreshSession.mockReturnValue(true);
    tokenManagerMocks.refreshToken.mockResolvedValue('refreshed-token');

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toMatchObject({ status: 401 });
    expect(tokenManagerMocks.clearTokens).toHaveBeenCalled();
  });

  test('surfaces network errors from fetch', async () => {
    const networkError = new TypeError('Failed to fetch');
    global.fetch = jest.fn().mockRejectedValue(networkError);

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toBe(networkError);
  });

  test('tolerates non-JSON error bodies on failed responses', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new SyntaxError('Unexpected token');
      },
    });

    const api = loadApi();
    await expect(api.request('/veterans/vet-1')).rejects.toMatchObject({
      status: 500,
      message: expect.stringMatching(/500/),
    });
  });

  test('getHeaders attaches the bearer token when one is available', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });

    const api = loadApi();
    await api.request('/flights', { method: 'GET' });

    const headers = global.fetch.mock.calls[0][1].headers;
    expect(headers.Authorization).toBe('Bearer access-token');
    expect(headers['Content-Type']).toBe('application/json');
  });
});