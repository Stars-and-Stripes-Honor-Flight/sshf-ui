/**
 * @jest-environment jsdom
 *
 * Home search writes veteran and guardian rows into sessionStorage.
 * Sign-out deletes those entries. These tests require the same deletion
 * from the session-end paths that leave the tab on the sign-in origin:
 * a failed refresh, a failed session check, and a 401 that redirects.
 * They fail until that cleanup exists.
 */

import { structuredResultsFixture } from '@/test/home-search-fixtures';
import { render, waitFor } from '@testing-library/react';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { authClient } from '@/lib/auth/domain/client';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import {
  HOME_SEARCH_LAST_KEY,
  readLastHomeSearch,
  serializeHomeSearch,
  writeLastHomeSearch,
} from '@/lib/home-search-last-search';
import {
  HOME_SEARCH_RESULTS_CACHE_KEY,
  readHomeSearchResults,
  writeHomeSearchResults,
} from '@/lib/home-search-results-cache';
import { UserProvider } from '@/contexts/auth/domain/user-context';

const ACCESS_KEY = 'google-access-token';
const EXPIRY_KEY = 'google-token-expiry';
const SESSION_KEY = 'google-has-refresh-session';
const PLACEHOLDER_ACCESS_TOKEN = 'placeholder-access-token';

const SEARCH_STATE = {
  text: 'smith',
  types: ['Veteran'],
  conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
  request: {
    text: 'smith',
    types: ['Veteran'],
    conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
    limit: 25,
  },
  trail: [undefined],
  index: 0,
};

function httpResult({ ok, status, body }) {
  return {
    ok,
    status,
    json: async () => body,
  };
}

function rememberHomeSearch(rows) {
  writeLastHomeSearch(SEARCH_STATE);
  const key = serializeHomeSearch(SEARCH_STATE);
  writeHomeSearchResults(key, {
    rows,
    trail: [undefined],
    index: 0,
    responseBookmark: null,
  });
  return key;
}

function expectStoredRows(key, rows) {
  const cached = readHomeSearchResults(key);
  expect(cached.rows).toEqual(rows);
  expect(cached.rows[0].phone).toBe(rows[0].phone);
  expect(cached.rows[1].name).toBe(rows[1].name);
  expect(readLastHomeSearch().text).toBe('smith');
  expect(sessionStorage.getItem(HOME_SEARCH_RESULTS_CACHE_KEY)).toContain(rows[0].phone);
  expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toContain('smith');
}

function expectSearchCacheCleared(key) {
  expect(sessionStorage.getItem(HOME_SEARCH_RESULTS_CACHE_KEY)).toBeNull();
  expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
  expect(readHomeSearchResults(key)).toBeNull();
  expect(readLastHomeSearch()).toBeNull();
}

function storeAccessToken({ hasRefreshSession }) {
  tokenManager.storeTokenData(PLACEHOLDER_ACCESS_TOKEN, 3600, { hasRefreshSession });
  tokenManager.stopPeriodicRefresh();
}

function expireAccessToken() {
  localStorage.setItem(EXPIRY_KEY, String(Date.now() - 1000));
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

describe('session end clears home search session data', () => {
  const originalFetch = global.fetch;
  let locationAssignments;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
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
    locationAssignments.restore();
    global.fetch = originalFetch;
  });

  test('a failed refresh deletes cached veteran and guardian rows', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: true });
    expireAccessToken();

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

    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expectSearchCacheCleared(key);
  });

  test('the periodic expiry check deletes cached rows when refresh fails', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: true });
    expireAccessToken();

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

    await tokenManager.checkAndRefreshToken();
    await drain();

    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expectSearchCacheCleared(key);
  });

  test('an expired access token with no refresh session deletes cached rows', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: false });
    expireAccessToken();

    await expect(tokenManager.getValidToken()).resolves.toBeNull();
    await drain();

    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
    expectSearchCacheCleared(key);
  });

  test('a failed session check deletes cached rows', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: true });
    localStorage.setItem('user-data', JSON.stringify({ id: 'staff-1' }));

    global.fetch.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/oauth2/v3/userinfo')) {
        return httpResult({ ok: false, status: 401, body: { error: 'userinfo rejected' } });
      }
      if (target.includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${target}`);
    });

    await expect(authClient.getUser()).resolves.toEqual({ data: null });
    await drain();

    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expect(localStorage.getItem('user-data')).toBeNull();
    expectSearchCacheCleared(key);
  });

  test('the mounted session check deletes cached rows when the access token is already expired', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: false });
    expireAccessToken();
    localStorage.setItem('user-data', JSON.stringify({ id: 'staff-1' }));
    localStorage.setItem('flights-list', JSON.stringify([{ id: 'flight-1' }]));

    render(
      <UserProvider>
        <div>session shell</div>
      </UserProvider>
    );

    await waitFor(() => {
      expect(localStorage.getItem('user-data')).toBeNull();
    });
    await drain();

    expect(localStorage.getItem('flights-list')).toBeNull();
    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expectSearchCacheCleared(key);
  });

  test('a 401 whose refresh fails redirects to sign-in and deletes cached rows', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: true });

    global.fetch.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/search/structured')) {
        return httpResult({ ok: false, status: 401, body: { error: 'unauthorized' } });
      }
      if (target.includes('/api/auth/refresh')) {
        return httpResult({ ok: false, status: 401, body: { error: 'refresh rejected' } });
      }
      if (target.includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${target}`);
    });

    await expect(api.postStructuredSearch(SEARCH_STATE.request)).rejects.toThrow('unauthorized');
    await drain();

    expect(locationAssignments.assigned).toContain(paths.auth.domain.signIn);
    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expectSearchCacheCleared(key);
  });

  test('a 401 with no refresh session redirects to sign-in and deletes cached rows', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: false });

    global.fetch.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/search/structured')) {
        return httpResult({ ok: false, status: 401, body: { error: 'unauthorized' } });
      }
      if (target.includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${target}`);
    });

    await expect(api.postStructuredSearch(SEARCH_STATE.request)).rejects.toThrow('unauthorized');
    await drain();

    expect(locationAssignments.assigned).toContain(paths.auth.domain.signIn);
    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expectSearchCacheCleared(key);
  });

  test('a 401 on the retry after a successful refresh redirects to sign-in and deletes cached rows', async () => {
    const rows = structuredResultsFixture().rows;
    const key = rememberHomeSearch(rows);
    expectStoredRows(key, rows);
    storeAccessToken({ hasRefreshSession: true });
    let searches = 0;

    global.fetch.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/search/structured')) {
        searches += 1;
        return httpResult({ ok: false, status: 401, body: { error: 'unauthorized' } });
      }
      if (target.includes('/api/auth/refresh')) {
        return httpResult({
          ok: true,
          status: 200,
          body: { accessToken: 'placeholder-refreshed-access-token', expiresIn: 3600 },
        });
      }
      if (target.includes('/api/auth/logout')) {
        return httpResult({ ok: true, status: 200, body: {} });
      }
      throw new Error(`unexpected fetch ${target}`);
    });

    await expect(api.postStructuredSearch(SEARCH_STATE.request)).rejects.toThrow('unauthorized');
    await drain();

    expect(searches).toBe(2);
    expect(locationAssignments.assigned).toContain(paths.auth.domain.signIn);
    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expectSearchCacheCleared(key);
  });
});
