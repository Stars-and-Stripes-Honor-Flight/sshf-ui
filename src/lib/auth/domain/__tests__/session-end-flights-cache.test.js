/**
 * @jest-environment jsdom
 *
 * Ensures every session-end path clears both the in-memory flight list and any
 * legacy `flights-list` localStorage entry (#487).
 */

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { authClient } from '@/lib/auth/domain/client';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { clearFlights, getFlights, isFlightsCacheStale, setFlightsCache } from '@/lib/flights';

const EXPIRY_KEY = 'google-token-expiry';
const PLACEHOLDER_ACCESS_TOKEN = 'placeholder-access-token';

const SAMPLE_FLIGHTS = [{ _id: 'flight-1', name: 'SSHF-May2026', flight_date: '2026-05-01' }];

function httpResult({ ok, status, body }) {
  return {
    ok,
    status,
    json: async () => body,
  };
}

function storeAccessToken({ hasRefreshSession }) {
  tokenManager.storeTokenData(PLACEHOLDER_ACCESS_TOKEN, 3600, { hasRefreshSession });
  tokenManager.stopPeriodicRefresh();
}

function expireAccessToken() {
  localStorage.setItem(EXPIRY_KEY, String(Date.now() - 1000));
}

function seedFlightCaches() {
  setFlightsCache(SAMPLE_FLIGHTS, { notify: false });
  localStorage.setItem('flights-list', JSON.stringify([{ _id: 'legacy-flight' }]));
  expect(getFlights()).toEqual(SAMPLE_FLIGHTS);
  expect(localStorage.getItem('flights-list')).not.toBeNull();
}

function expectFlightCachesCleared() {
  expect(getFlights()).toEqual([]);
  expect(isFlightsCacheStale()).toBe(true);
  expect(localStorage.getItem('flights-list')).toBeNull();
}

async function drain() {
  for (let step = 0; step < 5; step += 1) {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

function trackLocationAssignments() {
  const implSymbol = Object.getOwnPropertySymbols(window.location).find((symbol) => symbol.description === 'impl');
  const impl = window.location[implSymbol];
  const proto = Object.getPrototypeOf(impl);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'href');
  const assigned = [];
  Object.defineProperty(proto, 'href', {
    configurable: true,
    enumerable: descriptor.enumerable,
    get: descriptor.get,
    set(value) {
      assigned.push(String(value));
      descriptor.set.call(this, value);
    },
  });
  return {
    assigned,
    restore() {
      Object.defineProperty(proto, 'href', descriptor);
    },
  };
}

describe('session end clears flight caches (#487)', () => {
  const originalFetch = global.fetch;
  let locationAssignments;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    clearFlights({ notify: false });
    authClient.getUserPromise = null;
    tokenManager.isRefreshing = false;
    tokenManager.refreshQueue = [];
    tokenManager.stopPeriodicRefresh();
    locationAssignments = trackLocationAssignments();
    global.fetch = jest.fn(async () => {
      throw new Error('unexpected fetch');
    });
  });

  afterEach(() => {
    tokenManager.stopPeriodicRefresh();
    locationAssignments?.restore();
    global.fetch = originalFetch;
    clearFlights({ notify: false });
  });

  test('authClient.signOut clears in-memory flights and scrubs legacy localStorage', async () => {
    storeAccessToken({ hasRefreshSession: true });
    seedFlightCaches();

    global.fetch.mockImplementation(async (url) => {
      if (String(url).includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${url}`);
    });

    await authClient.signOut();

    expectFlightCachesCleared();
  });

  test('a failed tokenManager.refreshToken clears in-memory flights and scrubs legacy localStorage', async () => {
    storeAccessToken({ hasRefreshSession: true });
    expireAccessToken();
    seedFlightCaches();

    global.fetch.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/api/auth/refresh')) {
        return httpResult({ ok: false, status: 401, body: { error: 'refresh rejected' } });
      }
      if (target.includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${target}`);
    });

    await expect(tokenManager.refreshToken()).resolves.toBeNull();
    await drain();

    expectFlightCachesCleared();
  });

  test('an expired access token with no refresh session clears in-memory flights and scrubs legacy localStorage', async () => {
    storeAccessToken({ hasRefreshSession: false });
    expireAccessToken();
    seedFlightCaches();

    await expect(tokenManager.getValidToken()).resolves.toBeNull();
    await drain();

    expectFlightCachesCleared();
  });

  test('a 401 API response leading to handleUnauthorized clears in-memory flights and scrubs legacy localStorage', async () => {
    storeAccessToken({ hasRefreshSession: false });
    seedFlightCaches();

    global.fetch.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/flights')) {
        return httpResult({ ok: false, status: 401, body: { error: 'unauthorized' } });
      }
      if (target.includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${target}`);
    });

    await expect(api.listFlights()).rejects.toThrow('unauthorized');
    await drain();

    expect(locationAssignments.assigned).toContain(paths.auth.domain.signIn);
    expectFlightCachesCleared();
  });
});
