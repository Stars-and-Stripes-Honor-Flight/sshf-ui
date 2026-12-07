import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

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

const dashboardPayload = {
  generated_at: '2026-12-04T16:00:00.000Z',
  waitlist: {
    veterans: {
      WWII: 0,
      Korea: 5,
      Vietnam: 277,
      'Cold War': 168,
      'Gulf War': 35,
      Afghanistan: 0,
      Iraq: 0,
      Other: 11,
    },
  },
  flights: [],
};

describe('api.getDashboard', () => {
  beforeEach(() => {
    toast.error.mockClear();
  });

  test('GETs /dashboard and returns the JSON payload unchanged', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(dashboardPayload),
    });
    global.fetch = fetchMock;

    const result = await api.getDashboard();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url).endsWith('/dashboard')).toBe(true);
    expect(options.method).toBe('GET');
    expect(result).toEqual(dashboardPayload);
  });

  test('shows a toast and rethrows when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.getDashboard()).rejects.toThrow('Network error');
    expect(toast.error).toHaveBeenCalledWith('Failed to fetch dashboard: Network error');
  });
});
