import { api } from '@/lib/api';
import { refreshFlights } from '@/lib/flights';
import { toast } from '@/components/core/toaster';

jest.mock('@/lib/api', () => ({
  api: {
    listFlights: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
  },
}));

describe('refreshFlights', () => {
  beforeEach(() => {
    localStorage.clear();
    toast.error.mockClear();
    api.listFlights.mockReset();
  });

  test('toasts once and keeps the cached list when the refresh fails', async () => {
    localStorage.setItem('flights-list', JSON.stringify([{ id: 'cached' }]));
    const error = new Error('database exploded: secret detail');
    error.status = 500;
    api.listFlights.mockRejectedValue(error);

    await expect(refreshFlights()).resolves.toEqual([{ id: 'cached' }]);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith("Couldn't refresh the flight list.");
    expect(toast.error.mock.calls[0][0]).not.toMatch(/secret/);
  });
});
