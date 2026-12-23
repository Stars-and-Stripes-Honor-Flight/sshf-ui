import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { authClient } from '@/lib/auth/domain/client';
import { clearFlights, getFlights, refreshFlights, setFlightsCache } from '@/lib/flights';
import { UserProvider } from '@/contexts/auth/user-context';
import { useUser } from '@/hooks/use-user';
import { AuthGuard } from '@/components/auth/auth-guard';
import { FullAccessGuard } from '@/components/auth/full-access-guard';
import { toast } from '@/components/core/toaster';

const mockReplace = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  usePathname: () => '/search',
}));

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: {
    getUser: jest.fn(),
  },
}));

jest.mock('@/lib/api', () => ({
  api: {
    listFlights: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
  },
}));

jest.mock('@/lib/default-logger', () => ({
  logger: {
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

const READ_USER = {
  id: 'server-user',
  email: 'server@example.com',
  hasAccess: true,
  roles: ['READ'],
  permissions: ['records:read', 'exports:read'],
};

function SessionStatus() {
  const { isLoading, user, flights, flightsLoading } = useUser();

  return (
    <div>
      <span data-testid="session-loading">{String(isLoading)}</span>
      <span data-testid="flights-loading">{String(Boolean(flightsLoading))}</span>
      <span data-testid="session-user">{user ? 'present' : 'absent'}</span>
      <span data-testid="flight-count">{Array.isArray(flights) ? flights.length : 'missing'}</span>
    </div>
  );
}

function renderProtectedPage() {
  return render(
    <UserProvider>
      <SessionStatus />
      <AuthGuard>
        <FullAccessGuard>
          <div>Protected content</div>
        </FullAccessGuard>
      </AuthGuard>
    </UserProvider>
  );
}

describe('UserProvider checkSession', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    clearFlights({ notify: false });
  });

  test('does not render protected content from cached user-data before getUser settles', async () => {
    localStorage.setItem(
      'user-data',
      JSON.stringify({
        id: 'cached-user',
        email: 'cached@example.com',
        roles: ['READ'],
        permissions: ['records:read', 'exports:read'],
        hasAccess: true,
      })
    );

    let resolveGetUser;
    authClient.getUser.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveGetUser = resolve;
        })
    );

    renderProtectedPage();

    await waitFor(() => {
      expect(authClient.getUser).toHaveBeenCalled();
    });

    expect(screen.getByTestId('session-loading')).toHaveTextContent('true');
    expect(screen.getByTestId('session-user')).toHaveTextContent('absent');
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expect(screen.queryByText(/not authorized/i)).not.toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(localStorage.getItem('user-data')).not.toBeNull();

    resolveGetUser({ data: null });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(paths.auth.domain.signIn);
    });

    expect(localStorage.getItem('user-data')).toBeNull();
    expect(screen.getByTestId('session-loading')).toHaveTextContent('false');
    expect(screen.getByTestId('session-user')).toHaveTextContent('absent');
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  test('clears the cached user and redirects to sign-in when getUser fails', async () => {
    localStorage.setItem(
      'user-data',
      JSON.stringify({
        id: 'cached-user',
        email: 'cached@example.com',
        roles: ['READ'],
        permissions: ['records:read', 'exports:read'],
        hasAccess: true,
      })
    );
    localStorage.setItem('flights-list', JSON.stringify([{ id: 'flight-1' }]));
    setFlightsCache([{ id: 'flight-in-mem' }], { notify: false });
    authClient.getUser.mockResolvedValue({ error: 'Unable to load user' });

    renderProtectedPage();

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(paths.auth.domain.signIn);
    });

    expect(localStorage.getItem('user-data')).toBeNull();
    expect(localStorage.getItem('flights-list')).toBeNull();
    expect(getFlights()).toEqual([]);
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
  });

  test('renders protected content for a READ user without full-access group membership', async () => {
    authClient.getUser.mockResolvedValue({ data: READ_USER });

    renderProtectedPage();

    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expect(await screen.findByText('Protected content')).toBeInTheDocument();
    expect(screen.getByTestId('session-loading')).toHaveTextContent('false');
    expect(screen.getByTestId('session-user')).toHaveTextContent('present');
    expect(mockReplace).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(api.listFlights).toHaveBeenCalled();
    });
  });

  test('toasts once when the signed-in flight list cannot be loaded', async () => {
    const error = new Error('database exploded: secret detail');
    error.status = 500;
    api.listFlights.mockRejectedValue(error);
    authClient.getUser.mockResolvedValue({ data: READ_USER });

    renderProtectedPage();

    expect(await screen.findByText('Protected content')).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith("Couldn't load the flight list.");
    expect(toast.error.mock.calls[0][0]).not.toMatch(/secret/);
    expect(screen.getByTestId('flight-count')).toHaveTextContent('0');
  });

  test('fetches fresh flights on session bootstrap even when legacy flights-list exists in localStorage, and scrubs it', async () => {
    localStorage.setItem('flights-list', JSON.stringify([{ id: 'stale-legacy', name: 'SSHF-Old2020' }]));
    api.listFlights.mockResolvedValue([{ id: 'flight-fresh', name: 'SSHF-May2026' }]);
    authClient.getUser.mockResolvedValue({ data: READ_USER });

    renderProtectedPage();

    await waitFor(() => {
      expect(screen.getByTestId('flight-count')).toHaveTextContent('1');
    });
    expect(api.listFlights).toHaveBeenCalledTimes(1);
    expect(getFlights()).toEqual([{ id: 'flight-fresh', name: 'SSHF-May2026' }]);
    expect(localStorage.getItem('flights-list')).toBeNull();
  });

  test('keeps the same context value while the session is unchanged', async () => {
    const loadedFlights = [{ id: 'flight-2', name: 'SSHF-Fall2026' }];
    api.listFlights.mockResolvedValue(loadedFlights);
    authClient.getUser.mockResolvedValue({ data: READ_USER });
    const seen = [];

    function Probe() {
      seen.push(useUser());
      return null;
    }

    const { rerender } = render(
      <UserProvider>
        <Probe />
      </UserProvider>
    );

    await waitFor(() => {
      expect(seen.at(-1)?.isLoading).toBe(false);
      expect(seen.at(-1)?.flights).toEqual(loadedFlights);
    });

    const settled = seen.at(-1);
    rerender(
      <UserProvider>
        <Probe />
      </UserProvider>
    );

    expect(seen.at(-1)).toBe(settled);
  });

  test('publishes flights loaded after sign-in', async () => {
    api.listFlights.mockResolvedValue([{ id: 'flight-2', name: 'SSHF-Fall2026' }]);
    authClient.getUser.mockResolvedValue({ data: READ_USER });

    renderProtectedPage();

    await waitFor(() => {
      expect(screen.getByTestId('flight-count')).toHaveTextContent('1');
    });
    expect(api.listFlights).toHaveBeenCalledTimes(1);
    expect(getFlights()).toEqual([{ id: 'flight-2', name: 'SSHF-Fall2026' }]);
    expect(localStorage.getItem('flights-list')).toBeNull();
  });

  test('keeps flightsLoading true until a cold-cache flight fetch finishes', async () => {
    let resolveFlights;
    api.listFlights.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFlights = resolve;
        })
    );
    authClient.getUser.mockResolvedValue({ data: READ_USER });

    renderProtectedPage();

    expect(await screen.findByText('Protected content')).toBeInTheDocument();
    expect(screen.getByTestId('session-loading')).toHaveTextContent('false');
    expect(screen.getByTestId('flights-loading')).toHaveTextContent('true');
    expect(screen.getByTestId('flight-count')).toHaveTextContent('0');

    resolveFlights([{ id: 'flight-cold', name: 'SSHF-Cold2026' }]);

    await waitFor(() => {
      expect(screen.getByTestId('flights-loading')).toHaveTextContent('false');
      expect(screen.getByTestId('flight-count')).toHaveTextContent('1');
    });
  });

  test('updates context flights when refreshFlights writes a new cache', async () => {
    api.listFlights.mockResolvedValue([{ id: 'flight-1', name: 'SSHF-May2026' }]);
    authClient.getUser.mockResolvedValue({ data: READ_USER });

    renderProtectedPage();

    await waitFor(() => {
      expect(screen.getByTestId('flight-count')).toHaveTextContent('1');
    });

    api.listFlights.mockResolvedValue([
      { id: 'flight-1', name: 'SSHF-May2026' },
      { id: 'flight-3', name: 'SSHF-New2026' },
    ]);

    await refreshFlights();

    await waitFor(() => {
      expect(screen.getByTestId('flight-count')).toHaveTextContent('2');
    });
    expect(localStorage.getItem('flights-list')).toBeNull();
  });
});
