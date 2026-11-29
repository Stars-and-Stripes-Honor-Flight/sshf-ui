import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('test-token'),
    getRefreshToken: jest.fn(),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('review application API client', () => {
  let fetchMock;

  const mockFetchWith = (data, { ok = true, status = 200 } = {}) => {
    fetchMock = jest.fn().mockResolvedValue({
      ok,
      status,
      json: () => Promise.resolve(data),
    });
    global.fetch = fetchMock;
  };

  beforeEach(() => {
    toast.error.mockClear();
  });

  test('listReviewApplications calls GET /review/applications with status and limit', async () => {
    mockFetchWith({ rows: [{ id: '1', name: 'Test' }] });

    const rows = await api.listReviewApplications({ status: 'Hold', limit: 50 });

    const url = fetchMock.mock.calls[0][0];
    expect(url).toContain('/review/applications?');
    expect(url).toContain('status=Hold');
    expect(url).toContain('limit=50');
    expect(rows).toHaveLength(1);
  });

  test('updateReviewApplicationStatus PATCHes status endpoint', async () => {
    mockFetchWith({ _id: '1', app_status: 'Rejected' });

    await api.updateReviewApplicationStatus('1', {
      app_status: 'Rejected',
      app_status_note: 'Incomplete',
    });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/review/applications/1/status');
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body)).toEqual({
      app_status: 'Rejected',
      app_status_note: 'Incomplete',
    });
  });

  test('acceptReviewApplication POSTs to accept endpoint', async () => {
    mockFetchWith({ application: { _id: '1', app_status: 'Accepted' } });

    await api.acceptReviewApplication('1', { app_status_note: 'OK' });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/review/applications/1/accept');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ app_status_note: 'OK' });
  });

  test('getReviewApplicationPossibleMatches GETs possible-matches and returns the body', async () => {
    const body = {
      threshold: 50,
      matches: [
        {
          source: 'review',
          id: 'app-2',
          type: 'GuardianApp',
          name: 'Gina Ruiz',
          score: 66,
          reasons: ['Same last name'],
          crossType: true,
        },
      ],
    };
    mockFetchWith(body);

    const result = await api.getReviewApplicationPossibleMatches('app-1');

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/review/applications/app-1/possible-matches');
    expect(options.method).toBe('GET');
    expect(result).toEqual(body);
  });

  test('getReviewApplicationPossibleMatches shows toast and rethrows on failure', async () => {
    fetchMock = jest.fn().mockRejectedValue(new Error('Network error'));
    global.fetch = fetchMock;

    await expect(api.getReviewApplicationPossibleMatches('app-1')).rejects.toThrow('Network error');
    expect(toast.error).toHaveBeenCalledWith('Failed to fetch possible matches: Network error');
  });

  test('acceptReviewApplication shows toast on 409 without generic failure toast', async () => {
    fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: () => Promise.resolve({ error: 'Logistics modified' }),
    });
    global.fetch = fetchMock;

    await expect(api.acceptReviewApplication('1')).rejects.toMatchObject({ status: 409 });
    expect(toast.error).toHaveBeenCalledWith('Logistics modified');
  });
});
