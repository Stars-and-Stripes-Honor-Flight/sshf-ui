import { api } from '@/lib/api';
import {
  FLIGHTS_CACHE_TTL_MS,
  FLIGHTS_UPDATED_EVENT,
  clearFlights,
  getFlights,
  getFlightsSorted,
  isFlightsCacheStale,
  refreshFlights,
  refreshFlightsIfStale,
  setFlightsCache,
} from '@/lib/flights';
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

const THIRTY_MINUTES_MS = 30 * 60 * 1000;

describe('in-memory flight cache and refresh (#487)', () => {
  beforeEach(() => {
    jest.useRealTimers();
    localStorage.clear();
    clearFlights({ notify: false });
    toast.error.mockClear();
    api.listFlights.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
    clearFlights({ notify: false });
  });

  test('uses a 30-minute default cache TTL', () => {
    expect(FLIGHTS_CACHE_TTL_MS).toBe(THIRTY_MINUTES_MS);
  });

  test('stores flights in memory only and ignores legacy localStorage entries', () => {
    const legacy = [{ _id: 'legacy-1', name: 'SSHF-Legacy2020', flight_date: '2020-05-01' }];
    localStorage.setItem('flights-list', JSON.stringify(legacy));

    expect(getFlights()).toEqual([]);

    const flights = [
      { _id: 'flight-1', name: 'SSHF-Older2026', flight_date: '2026-04-01' },
      { _id: 'flight-2', name: 'SSHF-Newer2026', flight_date: '2026-10-01' },
    ];
    setFlightsCache(flights);

    expect(getFlights()).toEqual(flights);
    expect(getFlightsSorted().map((flight) => flight._id)).toEqual(['flight-2', 'flight-1']);
    expect(localStorage.getItem('flights-list')).toBeNull();
  });

  test('refreshFlights writes to memory, scrubs legacy localStorage, and notifies listeners', async () => {
    localStorage.setItem('flights-list', JSON.stringify([{ _id: 'stale' }]));
    const nextFlights = [{ _id: 'flight-9', name: 'SSHF-Refresh2026', flight_date: '2026-09-01' }];
    api.listFlights.mockResolvedValue(nextFlights);
    const seen = [];
    const onUpdate = (event) => seen.push(event.detail);
    window.addEventListener(FLIGHTS_UPDATED_EVENT, onUpdate);

    try {
      await expect(refreshFlights()).resolves.toEqual(nextFlights);

      expect(getFlights()).toEqual(nextFlights);
      expect(localStorage.getItem('flights-list')).toBeNull();
      expect(seen).toEqual([nextFlights]);
    } finally {
      window.removeEventListener(FLIGHTS_UPDATED_EVENT, onUpdate);
    }
  });

  test('refreshFlights deduplicates concurrent in-flight requests', async () => {
    let resolveList;
    api.listFlights.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveList = resolve;
        })
    );

    const first = refreshFlights();
    const second = refreshFlights();

    await Promise.resolve();
    expect(api.listFlights).toHaveBeenCalledTimes(1);

    const nextFlights = [{ _id: 'flight-dedup', name: 'SSHF-Dedup2026' }];
    resolveList(nextFlights);

    await expect(Promise.all([first, second])).resolves.toEqual([nextFlights, nextFlights]);
    expect(getFlights()).toEqual(nextFlights);
  });

  test('toasts once and keeps the cached list when a manual refresh fails', async () => {
    setFlightsCache([{ _id: 'cached', name: 'SSHF-Cached2026' }], { notify: false });
    const error = new Error('database exploded: secret detail');
    error.status = 500;
    api.listFlights.mockRejectedValue(error);

    await expect(refreshFlights()).resolves.toEqual([{ _id: 'cached', name: 'SSHF-Cached2026' }]);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith("Couldn't refresh the flight list.");
    expect(toast.error.mock.calls[0][0]).not.toMatch(/secret/);
  });

  test('keeps the cached list and does not toast when a silent refresh fails', async () => {
    const existing = [{ _id: 'cached', name: 'SSHF-Cached2026' }];
    setFlightsCache(existing, { notify: false });
    api.listFlights.mockRejectedValue(new Error('network error'));

    await expect(refreshFlights({ silent: true })).resolves.toEqual(existing);

    expect(toast.error).not.toHaveBeenCalled();
    expect(getFlights()).toEqual(existing);
  });

  test('clearFlights empties memory, scrubs legacy localStorage, notifies, and discards in-flight responses', async () => {
    localStorage.setItem('flights-list', JSON.stringify([{ _id: 'legacy' }]));
    setFlightsCache([{ _id: 'existing' }], { notify: false });

    let resolveInflight;
    api.listFlights.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveInflight = resolve;
        })
    );

    const seen = [];
    const onUpdate = (event) => seen.push(event.detail);
    window.addEventListener(FLIGHTS_UPDATED_EVENT, onUpdate);

    try {
      const inflight = refreshFlights();
      await Promise.resolve();

      clearFlights();

      expect(getFlights()).toEqual([]);
      expect(localStorage.getItem('flights-list')).toBeNull();
      expect(isFlightsCacheStale()).toBe(true);
      expect(seen).toEqual([[]]);

      resolveInflight([{ _id: 'after-logout', name: 'SSHF-ShouldDiscard' }]);
      await expect(inflight).resolves.toEqual([]);

      expect(getFlights()).toEqual([]);
      expect(seen).toEqual([[]]);
    } finally {
      window.removeEventListener(FLIGHTS_UPDATED_EVENT, onUpdate);
    }
  });

  test('isFlightsCacheStale and refreshFlightsIfStale respect the 30-minute TTL and fail silently', async () => {
    jest.useFakeTimers();
    const start = new Date('2026-12-23T14:00:00Z');
    jest.setSystemTime(start);

    expect(isFlightsCacheStale()).toBe(true);

    const initial = [{ _id: 'flight-initial', name: 'SSHF-Initial2026', flight_date: '2026-11-01' }];
    setFlightsCache(initial, { notify: false });

    expect(isFlightsCacheStale()).toBe(false);
    await expect(refreshFlightsIfStale()).resolves.toEqual(initial);
    expect(api.listFlights).not.toHaveBeenCalled();

    jest.setSystemTime(start.getTime() + 29 * 60 * 1000);
    expect(isFlightsCacheStale()).toBe(false);
    await expect(refreshFlightsIfStale()).resolves.toEqual(initial);
    expect(api.listFlights).not.toHaveBeenCalled();

    jest.setSystemTime(start.getTime() + THIRTY_MINUTES_MS);
    expect(isFlightsCacheStale()).toBe(true);

    const updated = [{ _id: 'flight-updated', name: 'SSHF-Updated2026', flight_date: '2026-12-01' }];
    api.listFlights.mockResolvedValueOnce(updated);
    await expect(refreshFlightsIfStale()).resolves.toEqual(updated);
    expect(api.listFlights).toHaveBeenCalledTimes(1);
    expect(getFlights()).toEqual(updated);
    expect(isFlightsCacheStale()).toBe(false);

    jest.setSystemTime(start.getTime() + 2 * THIRTY_MINUTES_MS);
    expect(isFlightsCacheStale()).toBe(true);
    api.listFlights.mockRejectedValueOnce(new Error('offline'));
    await expect(refreshFlightsIfStale()).resolves.toEqual(updated);
    expect(toast.error).not.toHaveBeenCalled();
  });
});
