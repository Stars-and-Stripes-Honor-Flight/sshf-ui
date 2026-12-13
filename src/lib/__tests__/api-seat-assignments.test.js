jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
  },
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('test-token'),
    hasRefreshSession: jest.fn(() => false),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('ApiClient seat and assignment methods', () => {
  let fetchMock;
  let api;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true }),
    });
    global.fetch = fetchMock;
    jest.isolateModules(() => {
      api = require('@/lib/api').api;
    });
  });

  test('updateVeteranSeat PATCHes /veterans/{id}/seat with the seat value', async () => {
    await api.updateVeteranSeat('vet-42', '12A');

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/veterans/vet-42/seat');
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body)).toEqual({ value: '12A' });
  });

  test('updateGuardianSeat PATCHes /guardians/{id}/seat with the seat value', async () => {
    await api.updateGuardianSeat('grd-7', 'NF');

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/guardians/grd-7/seat');
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body)).toEqual({ value: 'NF' });
  });

  test('addVeteransToFlight POSTs veteranCount to /flights/{id}/assignments', async () => {
    await api.addVeteransToFlight('flight-99', 3);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/flights/flight-99/assignments');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ veteranCount: 3 });
  });

  test('toasts and rethrows when a seat update fails', async () => {
    let toast;
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: () => Promise.resolve({ message: 'bad gateway' }),
    });

    jest.isolateModules(() => {
      toast = require('@/components/core/toaster').toast;
      api = require('@/lib/api').api;
    });

    await expect(api.updateVeteranSeat('vet-1', '1A')).rejects.toMatchObject({ status: 502 });
    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/Failed to update veteran seat/i));
  });
});