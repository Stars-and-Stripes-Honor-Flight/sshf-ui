jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/lib/auth/permissions-refresh', () => ({
  notifyPermissionsStale: jest.fn(),
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn(async () => 'access-token'),
    hasRefreshSession: jest.fn(() => false),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('ApiClient exportFullData', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    jest.clearAllMocks();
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

  function loadModules() {
    let api;
    let notifyPermissionsStale;
    jest.isolateModules(() => {
      api = require('@/lib/api').api;
      notifyPermissionsStale = require('@/lib/auth/permissions-refresh').notifyPermissionsStale;
    });
    return { api, notifyPermissionsStale };
  }

  test('posts trimmed reason to /exports/full and returns the raw response on 200', async () => {
    const rawResponse = {
      ok: true,
      status: 200,
      headers: new Headers({
        'Content-Disposition': 'attachment; filename="sshf-full-export-2027-01-02T15-00-00Z.zip"',
        'X-Export-Id': 'exp-1234',
      }),
      blob: jest.fn(async () => new Blob(['zip'], { type: 'application/zip' })),
    };
    global.fetch = jest.fn(async () => rawResponse);

    const { api } = loadModules();
    const response = await api.exportFullData({ reason: '  Board archival migration  ' });

    expect(response).toBe(rawResponse);
    expect(global.fetch).toHaveBeenCalledWith('https://api.example.test/exports/full', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer access-token',
      },
      body: JSON.stringify({ reason: 'Board archival migration' }),
    });
  });

  test('sends an empty JSON object when reason is omitted or blank', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers(),
      blob: jest.fn(async () => new Blob(['zip'], { type: 'application/zip' })),
    }));

    const { api } = loadModules();
    await api.exportFullData();
    await api.exportFullData({ reason: '   ' });

    expect(global.fetch).toHaveBeenNthCalledWith(1, 'https://api.example.test/exports/full', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer access-token',
      },
      body: JSON.stringify({}),
    });
    expect(global.fetch).toHaveBeenNthCalledWith(2, 'https://api.example.test/exports/full', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer access-token',
      },
      body: JSON.stringify({}),
    });
  });

  test.each([
    [400, { error: 'Reason must not exceed 500 characters' }, 'Reason must not exceed 500 characters'],
    [500, { error: 'Failed to build export' }, 'Failed to build export'],
    [503, { error: 'Database session could not be established' }, 'Database session could not be established'],
  ])('propagates status %i and server error message', async (status, body, message) => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status,
      headers: new Headers(),
      json: async () => body,
    }));

    const { api } = loadModules();
    await expect(api.exportFullData({ reason: 'Quarterly archive' })).rejects.toMatchObject({
      status,
      message,
    });
  });

  test('propagates single-flight 429 message and Retry-After header', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 429,
      headers: new Headers({ 'Retry-After': '60' }),
      json: async () => ({
        error: 'A full data export is already in progress. Please try again shortly.',
      }),
    }));

    const { api } = loadModules();
    await expect(api.exportFullData({ reason: 'Quarterly archive' })).rejects.toMatchObject({
      status: 429,
      message: 'A full data export is already in progress. Please try again shortly.',
      retryAfter: 60,
    });
  });

  test('propagates rate-limit 429 message without Retry-After header', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 429,
      headers: new Headers(),
      json: async () => ({
        message: 'Too many requests. Please wait and try again.',
      }),
    }));

    const { api } = loadModules();
    let caught;
    try {
      await api.exportFullData({ reason: 'Quarterly archive' });
    } catch (error) {
      caught = error;
    }

    expect(caught).toMatchObject({
      status: 429,
      message: 'Too many requests. Please wait and try again.',
    });
    expect(caught.retryAfter).toBeUndefined();
  });

  test('uses safe copy and refreshes stale permissions on 403 with requiredPermission', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 403,
      headers: new Headers(),
      json: async () => ({
        message: 'Forbidden: requires permission exports:admin',
        requiredPermission: 'exports:admin',
      }),
    }));

    const { api, notifyPermissionsStale } = loadModules();
    await expect(api.exportFullData({ reason: 'Quarterly archive' })).rejects.toMatchObject({
      status: 403,
      message: expect.stringMatching(/don't have access to this page/i),
    });
    await expect(api.exportFullData({ reason: 'Quarterly archive' })).rejects.toMatchObject({
      message: expect.not.stringMatching(/exports:admin|Forbidden: requires permission|localhost/i),
    });
    expect(notifyPermissionsStale).toHaveBeenCalled();
  });

  test('refreshes stale permissions on 403 from /exports/full even without requiredPermission', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 403,
      headers: new Headers(),
      json: async () => ({ error: 'Forbidden' }),
    }));

    const { api, notifyPermissionsStale } = loadModules();
    await expect(api.exportFullData({ reason: 'Quarterly archive' })).rejects.toMatchObject({
      status: 403,
      message: expect.not.stringMatching(/exports:admin|Forbidden|localhost/i),
    });
    expect(notifyPermissionsStale).toHaveBeenCalledTimes(1);
  });
});
