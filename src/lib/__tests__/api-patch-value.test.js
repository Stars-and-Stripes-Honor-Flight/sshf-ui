jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('test-token'),
    hasRefreshSession: jest.fn(() => false),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('normalized person PATCH helpers', () => {
  let api;
  let fetchMock;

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

  test.each([
    ['updateVeteranSeat', 'vet-1', '12A', '/veterans/vet-1/seat', '12A'],
    ['updateGuardianSeat', 'grd-1', '14C', '/guardians/grd-1/seat', '14C'],
    ['updateVeteranApparelShirtSize', 'vet-2', 'L', '/veterans/vet-2/apparel-shirt-size', 'L'],
    ['updateGuardianApparelJacketSize', 'grd-2', 'XL', '/guardians/grd-2/apparel-jacket-size', 'XL'],
    ['updateVeteranApparelNotes', 'vet-3', 'Needs a larger shirt', '/veterans/vet-3/apparel-notes', 'Needs a larger shirt'],
    ['updateGuardianWaiver', 'grd-3', true, '/guardians/grd-3/waiver', true],
    ['updateVeteranMailCallReceived', 'vet-4', false, '/veterans/vet-4/mail-call-received', false],
  ])('%s PATCHes { value } through the shared helper', async (method, id, value, path, expected) => {
    await api[method](id, value);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.example.test${path}`);
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body)).toEqual({ value: expected });
  });
});
