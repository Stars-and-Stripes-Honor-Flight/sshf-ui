jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn(async () => 'token'),
    hasRefreshSession: jest.fn(() => false),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('reports API client', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
    jest.resetModules();
  });

  test('exposes listReports and runReport', () => {
    let api;
    jest.isolateModules(() => {
      api = require('@/lib/api').api;
    });

    expect(typeof api.listReports).toBe('function');
    expect(typeof api.runReport).toBe('function');
  });

  test('runReport GETs /reports/flight-packet with an encoded flightId', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ sections: [] }),
    }));
    global.fetch = fetchMock;

    let api;
    jest.isolateModules(() => {
      api = require('@/lib/api').api;
    });

    await api.runReport('flight-packet', { flightId: 'flight 214/a' });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/reports/flight-packet?flightId=flight+214%2Fa',
      expect.objectContaining({ method: 'GET' })
    );
  });
});
