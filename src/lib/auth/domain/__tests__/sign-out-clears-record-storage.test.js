/**
 * Sign-out and the other session-ending paths must drop record data that
 * browser storage keeps after the access token and account profile are gone.
 *
 * These tests fail while that data is still readable with no session.
 * UI preferences (activity column preset, nav open state, expanded-section
 * flags, previousPage) are not record data and are not asserted here.
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { UserPopover } from '@/components/main/layout/user-popover/user-popover';
import { QueryView } from '@/components/main/query/query-view';
import {
  getFlightRosterControlsStorageKey,
  saveFlightRosterControls,
} from '@/components/main/flight/flight-roster-controls-storage';
import { UserProvider } from '@/contexts/auth/user-context';
import { useUser } from '@/hooks/use-user';
import { api } from '@/lib/api';
import { notifyPermissionsStale } from '@/lib/auth/permissions-refresh';
import { authClient } from '@/lib/auth/domain/client';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { saveLastQuery, saveQuery } from '@/lib/query-storage';

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@mui/material/styles', () => {
  const actual = jest.requireActual('@mui/material/styles');
  return {
    ...actual,
    useColorScheme: () => ({ mode: 'light', setMode: jest.fn() }),
  };
});

jest.mock('@/components/core/code-highlighter', () => ({
  CodeHighlighter: ({ children }) => <pre>{children}</pre>,
}));

const FLIGHTS_KEY = 'flights-list';
const SAVED_QUERIES_KEY = 'sshf-saved-mango-queries';
const LAST_QUERY_KEY = 'sshf-last-mango-query';
const ROSTER_PREFIX = 'sshf.flightRosterControls.v1.';
const PAIRING_VETERAN_KEY = 'pairingVeteranId';

const FLIGHT_ID = 'flight-document-placeholder';
const OTHER_FLIGHT_ID = 'flight-document-other';
const FLIGHT_NAME = 'SSHF-Example';
const NAME_IN_SELECTOR = 'Examplelast';
const OTHER_ROSTER_NAME = 'Otherexample';
const VETERAN_DOCUMENT_ID = 'veteran-document-placeholder';
const RESULT_ONLY_MARKER = 'result-only-marker';
const PLACEHOLDER_ACCESS = 'placeholder-not-a-secret';

const FLIGHT_LIST = [
  {
    _id: FLIGHT_ID,
    name: FLIGHT_NAME,
    flight_date: '2011-11-05',
    capacity: 24,
    completed: false,
  },
];

const QUERY_WITH_NAME = {
  selector: { type: 'Veteran', 'name.last': NAME_IN_SELECTOR },
  fields: ['_id', 'name'],
  limit: 25,
};

function storageBlob() {
  const dump = { local: {}, session: {} };

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    dump.local[key] = localStorage.getItem(key);
  }

  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    dump.session[key] = sessionStorage.getItem(key);
  }

  return JSON.stringify(dump);
}

function recordResidue() {
  const problems = [];
  const blob = storageBlob();

  if (localStorage.getItem(FLIGHTS_KEY) !== null) {
    problems.push(FLIGHTS_KEY);
  }
  if (localStorage.getItem(SAVED_QUERIES_KEY) !== null) {
    problems.push(`local:${SAVED_QUERIES_KEY}`);
  }
  if (sessionStorage.getItem(SAVED_QUERIES_KEY) !== null) {
    problems.push(`session:${SAVED_QUERIES_KEY}`);
  }
  if (localStorage.getItem(LAST_QUERY_KEY) !== null) {
    problems.push(`local:${LAST_QUERY_KEY}`);
  }
  if (sessionStorage.getItem(LAST_QUERY_KEY) !== null) {
    problems.push(`session:${LAST_QUERY_KEY}`);
  }
  if (sessionStorage.getItem(PAIRING_VETERAN_KEY) !== null) {
    problems.push(`session:${PAIRING_VETERAN_KEY}`);
  }

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && key.startsWith(ROSTER_PREFIX)) {
      problems.push(key);
    }
  }

  for (const marker of [
    NAME_IN_SELECTOR,
    OTHER_ROSTER_NAME,
    FLIGHT_NAME,
    FLIGHT_ID,
    OTHER_FLIGHT_ID,
    VETERAN_DOCUMENT_ID,
    RESULT_ONLY_MARKER,
  ]) {
    if (blob.includes(marker)) {
      problems.push(`contains:${marker}`);
    }
  }

  return problems;
}

function installFetch(impl) {
  global.fetch = jest.fn(async (url, init) => {
    if (impl) {
      return impl(url, init);
    }

    const href = String(url);
    if (href.includes('/api/auth/logout')) {
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }

    return { ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) };
  });
}

function seedRosterFilters() {
  saveFlightRosterControls(FLIGHT_ID, { nameFilter: NAME_IN_SELECTOR });
  saveFlightRosterControls(OTHER_FLIGHT_ID, { nameFilter: OTHER_ROSTER_NAME });
}

function seedFlightList() {
  localStorage.setItem(FLIGHTS_KEY, JSON.stringify(FLIGHT_LIST));
}

function seedPairingVeteranId() {
  sessionStorage.setItem(PAIRING_VETERAN_KEY, VETERAN_DOCUMENT_ID);
}

function copyQueriesIntoSessionStorage() {
  sessionStorage.setItem(SAVED_QUERIES_KEY, localStorage.getItem(SAVED_QUERIES_KEY));
  sessionStorage.setItem(LAST_QUERY_KEY, localStorage.getItem(LAST_QUERY_KEY));
}

async function runAndSaveNamedQuery() {
  jest.spyOn(api, 'postQuery').mockResolvedValue({
    docs: [{ _id: RESULT_ONLY_MARKER, type: 'Veteran' }],
    bookmark: RESULT_ONLY_MARKER,
  });

  const user = userEvent.setup();
  const view = render(<QueryView />);

  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: JSON.stringify(QUERY_WITH_NAME) },
  });

  await user.click(screen.getByRole('button', { name: 'Run Query' }));

  await waitFor(() => {
    expect(localStorage.getItem(LAST_QUERY_KEY)).toContain(NAME_IN_SELECTOR);
  });
  expect(storageBlob()).not.toContain(RESULT_ONLY_MARKER);

  await user.click(screen.getByRole('button', { name: 'Save Query' }));
  await user.type(screen.getByRole('textbox', { name: 'Query Name' }), 'Example veterans');
  await user.click(screen.getByRole('button', { name: 'Save' }));

  await waitFor(() => {
    expect(localStorage.getItem(SAVED_QUERIES_KEY)).toContain(NAME_IN_SELECTOR);
  });

  view.unmount();
  api.postQuery.mockRestore();
}

function SessionProbe() {
  const { isLoading } = useUser();
  return <span data-testid="session-loading">{String(isLoading)}</span>;
}

async function settleSignedOutSession() {
  render(
    <UserProvider>
      <SessionProbe />
    </UserProvider>
  );

  await waitFor(() => {
    expect(screen.getByTestId('session-loading')).toHaveTextContent('false');
  });
}

describe('record data leaves browser storage when the session ends', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    authClient.getUserPromise = null;
    tokenManager.stopPeriodicRefresh();
    tokenManager.removeLocalCredentials();
    installFetch();
  });

  afterEach(() => {
    tokenManager.stopPeriodicRefresh();
    authClient.getUserPromise = null;
    jest.restoreAllMocks();
  });

  test('Sign out from the account menu removes the flight list, saved queries, last query, and roster filters', async () => {
    const user = userEvent.setup();

    await runAndSaveNamedQuery();
    seedRosterFilters();
    seedFlightList();
    seedPairingVeteranId();
    copyQueriesIntoSessionStorage();

    expect(recordResidue()).toEqual(
      expect.arrayContaining([
        FLIGHTS_KEY,
        `local:${SAVED_QUERIES_KEY}`,
        `local:${LAST_QUERY_KEY}`,
        `session:${SAVED_QUERIES_KEY}`,
        `session:${LAST_QUERY_KEY}`,
        `session:${PAIRING_VETERAN_KEY}`,
        getFlightRosterControlsStorageKey(FLIGHT_ID),
        getFlightRosterControlsStorageKey(OTHER_FLIGHT_ID),
        `contains:${NAME_IN_SELECTOR}`,
        `contains:${FLIGHT_NAME}`,
      ])
    );

    render(
      <UserPopover
        open
        anchorEl={document.body}
        onClose={() => {}}
        user={{ firstName: 'Ada', lastName: 'Example' }}
      />
    );

    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(recordResidue()).toEqual([]);
  });

  test('the sign-in page session check removes record data left in browser storage', async () => {
    await runAndSaveNamedQuery();
    seedRosterFilters();
    seedFlightList();
    seedPairingVeteranId();
    copyQueriesIntoSessionStorage();

    await settleSignedOutSession();

    expect(recordResidue()).toEqual([]);
  });

  test('a records-read session caches the flight list, and ending that session removes it', async () => {
    tokenManager.storeTokenData(PLACEHOLDER_ACCESS, 3600);
    installFetch(async (url) => {
      const href = String(url);
      if (href.includes('oauth2/v3/userinfo')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            sub: 'staff-1',
            email: 'staff@example.com',
            given_name: 'Ada',
            family_name: 'Example',
          }),
        };
      }
      if (href.includes('/api/auth/logout')) {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return { ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) };
    });
    jest.spyOn(api, 'getPermissions').mockResolvedValue({
      permissions: ['records:read'],
      roles: ['READ'],
      hasAccess: true,
    });
    jest.spyOn(api, 'listFlights').mockResolvedValue(FLIGHT_LIST);

    render(
      <UserProvider>
        <SessionProbe />
      </UserProvider>
    );

    await waitFor(() => {
      expect(localStorage.getItem(FLIGHTS_KEY)).toContain(FLIGHT_NAME);
    });
    expect(localStorage.getItem(FLIGHTS_KEY)).toContain(String(FLIGHT_LIST[0].capacity));
    expect(localStorage.getItem(FLIGHTS_KEY)).toContain(FLIGHT_ID);

    await authClient.signOut();

    expect(localStorage.getItem(FLIGHTS_KEY)).toBeNull();
    expect(storageBlob()).not.toContain(FLIGHT_NAME);
    expect(storageBlob()).not.toContain(FLIGHT_ID);
  });

  test('a 401 from the API removes the same record data', async () => {
    await runAndSaveNamedQuery();
    seedRosterFilters();
    seedFlightList();
    seedPairingVeteranId();
    copyQueriesIntoSessionStorage();

    await expect(api.getPermissions()).rejects.toThrow();

    expect(recordResidue()).toEqual([]);
  });

  test('a failed refresh that ends the session removes the same record data', async () => {
    saveQuery('Example veterans', QUERY_WITH_NAME);
    saveLastQuery(QUERY_WITH_NAME);
    seedRosterFilters();
    seedFlightList();
    seedPairingVeteranId();
    copyQueriesIntoSessionStorage();

    localStorage.setItem('google-has-refresh-session', '1');
    localStorage.setItem('google-token-expiry', '1');
    installFetch(async (url) => {
      const href = String(url);
      if (href.includes('/api/auth/logout')) {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return { ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) };
    });

    await expect(tokenManager.refreshToken()).resolves.toBeNull();

    expect(recordResidue()).toEqual([]);
  });

  test('a permission refresh with no session removes record data written after the first check', async () => {
    await settleSignedOutSession();

    saveQuery('Example veterans', QUERY_WITH_NAME);
    saveLastQuery(QUERY_WITH_NAME);
    seedRosterFilters();
    seedFlightList();
    seedPairingVeteranId();
    copyQueriesIntoSessionStorage();
    expect(recordResidue().length).toBeGreaterThan(0);

    notifyPermissionsStale();

    await waitFor(() => {
      expect(recordResidue()).toEqual([]);
    });
  });

  test('queries saved only to sessionStorage are removed when localStorage rejects the write', async () => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function setItem(key, value) {
      if (this === window.localStorage && (key === SAVED_QUERIES_KEY || key === LAST_QUERY_KEY)) {
        throw new DOMException('quota', 'QuotaExceededError');
      }
      return originalSetItem.call(this, key, value);
    };

    try {
      saveQuery('Example veterans', QUERY_WITH_NAME);
      saveLastQuery(QUERY_WITH_NAME);
    } finally {
      Storage.prototype.setItem = originalSetItem;
    }

    expect(localStorage.getItem(SAVED_QUERIES_KEY)).toBeNull();
    expect(sessionStorage.getItem(SAVED_QUERIES_KEY)).toContain(NAME_IN_SELECTOR);
    expect(sessionStorage.getItem(LAST_QUERY_KEY)).toContain(NAME_IN_SELECTOR);

    await authClient.signOut();

    expect(sessionStorage.getItem(SAVED_QUERIES_KEY)).toBeNull();
    expect(sessionStorage.getItem(LAST_QUERY_KEY)).toBeNull();
    expect(storageBlob()).not.toContain(NAME_IN_SELECTOR);
  });

  test('a userinfo failure that drops the session removes record data', async () => {
    saveQuery('Example veterans', QUERY_WITH_NAME);
    saveLastQuery(QUERY_WITH_NAME);
    seedRosterFilters();
    seedFlightList();
    seedPairingVeteranId();

    tokenManager.storeTokenData(PLACEHOLDER_ACCESS, 3600);
    installFetch(async (url) => {
      const href = String(url);
      if (href.includes('/api/auth/logout')) {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return { ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) };
    });

    await settleSignedOutSession();

    expect(recordResidue()).toEqual([]);
  });
});
