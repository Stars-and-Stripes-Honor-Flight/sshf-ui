import React from 'react';
import { screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { UserContext } from '@/contexts/auth/user-context';
import { FlightsListView } from '../flights-list-view';
import { renderWithTheme } from '@/test/theme-render';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => ({
    get: () => null,
    toString: () => '',
  }),
}));

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(() => []),
  refreshFlights: jest.fn(),
  refreshFlightsIfStale: jest.fn(),
  formatFlightNameForDisplay: (flightName) => String(flightName || '').replace(/^SSHF-/i, ''),
}));

const { refreshFlightsIfStale } = jest.requireMock('@/lib/flights');

const CONTEXT_FLIGHTS = [
  {
    _id: 'flight-context-1',
    name: 'SSHF-Context2099',
    flight_date: '2099-06-01',
    capacity: 40,
    completed: false,
  },
];

describe('FlightsListView flight source', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('reads the signed-in flight list from UserProvider and does not poll localStorage', () => {
    const intervalSpy = jest.spyOn(window, 'setInterval');

    renderWithTheme(
      <UserContext.Provider
        value={{
          user: { id: 'user-1', permissions: [] },
          error: null,
          isLoading: false,
          flightsLoading: false,
          flights: CONTEXT_FLIGHTS,
          checkSession: async () => {},
        }}
      >
        <FlightsListView />
      </UserContext.Provider>
    );

    expect(screen.getByRole('heading', { name: /Context2099/ })).toBeInTheDocument();
    expect(intervalSpy.mock.calls.some((call) => call[1] === 200)).toBe(false);
    intervalSpy.mockRestore();
  });

  test('keeps the loading skeleton while UserProvider is still fetching a cold flight cache', () => {
    renderWithTheme(
      <UserContext.Provider
        value={{
          user: { id: 'user-1', permissions: [] },
          error: null,
          isLoading: false,
          flightsLoading: true,
          flights: [],
          checkSession: async () => {},
        }}
      >
        <FlightsListView />
      </UserContext.Provider>
    );

    expect(screen.getByRole('progressbar', { name: 'Loading flights' })).toBeInTheDocument();
    expect(screen.queryByText(/No flights found/i)).not.toBeInTheDocument();
  });

  test('triggers stale-while-revalidate refresh on mount without showing a loading skeleton when flights are already in context', () => {
    renderWithTheme(
      <UserContext.Provider
        value={{
          user: { id: 'user-1', permissions: [] },
          error: null,
          isLoading: false,
          flightsLoading: false,
          flights: CONTEXT_FLIGHTS,
          checkSession: async () => {},
        }}
      >
        <FlightsListView />
      </UserContext.Provider>
    );

    expect(refreshFlightsIfStale).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: /Context2099/ })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar', { name: 'Loading flights' })).not.toBeInTheDocument();
  });

  test('does not trigger refreshFlightsIfStale while UserProvider is still loading a cold flight list', () => {
    renderWithTheme(
      <UserContext.Provider
        value={{
          user: { id: 'user-1', permissions: [] },
          error: null,
          isLoading: false,
          flightsLoading: true,
          flights: [],
          checkSession: async () => {},
        }}
      >
        <FlightsListView />
      </UserContext.Provider>
    );

    expect(refreshFlightsIfStale).not.toHaveBeenCalled();
  });
});
