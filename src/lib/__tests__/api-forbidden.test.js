jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn(async () => 'token'),
    getRefreshToken: jest.fn(() => null),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('ApiClient 403 handling', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    jest.clearAllMocks();
    jest.resetModules();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
  });

  test('throws a safe message and does not toast on 403', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden: Account not permitted' }),
    }));

    let api;
    let toast;
    jest.isolateModules(() => {
      toast = require('@/components/core/toaster').toast;
      api = require('@/lib/api').api;
    });

    await expect(api.request('/veterans/abc')).rejects.toMatchObject({
      status: 403,
      message: expect.stringMatching(/not authorized|permission|forbidden/i),
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('maps a permission 403 to friendlier copy that never names the required permission', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({
        message: 'Forbidden: requires permission records:delete',
        requiredPermission: 'records:delete',
      }),
    }));

    let api;
    let toast;
    jest.isolateModules(() => {
      toast = require('@/components/core/toaster').toast;
      api = require('@/lib/api').api;
    });

    await expect(api.request('/veterans/abc')).rejects.toMatchObject({
      status: 403,
      requiredPermission: 'records:delete',
      message: expect.stringMatching(/don't have access to this page/i),
    });
    await expect(api.request('/veterans/abc')).rejects.toMatchObject({
      message: expect.not.stringMatching(/records:delete|Forbidden: requires permission|localhost/i),
    });
    await expect(api.request('/veterans/abc')).rejects.toMatchObject({
      message: expect.stringMatching(/contact an SSHF administrator/i),
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('logs a fixed string plus status and does not toast on 403', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({ message: 'internal detail 9f3c' }),
    }));
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    let api;
    let toast;
    jest.isolateModules(() => {
      toast = require('@/components/core/toaster').toast;
      api = require('@/lib/api').api;
    });

    try {
      await expect(api.request('/reports/flight-packet')).rejects.toMatchObject({ status: 403 });
      expect(toast.error).not.toHaveBeenCalled();
      expect(errorSpy.mock.calls.flat().filter((arg) => arg instanceof Error)).toEqual([]);
      expect(errorSpy.mock.calls).toEqual(expect.arrayContaining([expect.arrayContaining([expect.any(String), 403])]));
      const logged = errorSpy.mock.calls
        .flat()
        .map((arg) => (typeof arg === 'string' ? arg : ''))
        .join(' ');
      expect(logged).not.toContain('internal detail 9f3c');
    } finally {
      errorSpy.mockRestore();
    }
  });

  test('logs a fixed string plus status for a non-403 failure and does not toast from request()', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 502,
      json: async () => ({ message: 'internal detail 9f3c' }),
    }));
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    let api;
    let toast;
    jest.isolateModules(() => {
      toast = require('@/components/core/toaster').toast;
      api = require('@/lib/api').api;
    });

    try {
      await expect(api.request('/reports/flight-packet')).rejects.toMatchObject({ status: 502 });
      expect(toast.error).not.toHaveBeenCalled();
      expect(errorSpy.mock.calls.flat().filter((arg) => arg instanceof Error)).toEqual([]);
      expect(errorSpy.mock.calls).toEqual(expect.arrayContaining([expect.arrayContaining([expect.any(String), 502])]));
      const logged = errorSpy.mock.calls
        .flat()
        .map((arg) => (typeof arg === 'string' ? arg : ''))
        .join(' ');
      expect(logged).not.toContain('internal detail 9f3c');
    } finally {
      errorSpy.mockRestore();
    }
  });
});
