import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { FlightsListView } from '../flights-list-view';
import { UserContext } from '@/contexts/auth/user-context';
import { renderWithTheme, rerenderWithTheme } from '@/test/theme-render';

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
    toString: () => urlParams.toString(),
  }),
}));

let urlParams = new URLSearchParams();
let rerenderFlightsList;

function syncUrlParamsFromReplace(url) {
  const raw = String(url);
  if (raw === '/search-flights') {
    urlParams = new URLSearchParams();
    return;
  }
  if (raw.startsWith('?')) {
    urlParams = new URLSearchParams(raw.slice(1));
  }
}

function flightsListTree() {
  return (
    <UserContext.Provider
      value={{
        user: { id: 'user-1', permissions: [] },
        error: null,
        isLoading: false,
        flightsLoading: false,
        flights: getFlightsSorted(),
        checkSession: async () => {},
      }}
    >
      <FlightsListView />
    </UserContext.Provider>
  );
}

function renderFlightsList() {
  const view = renderWithTheme(flightsListTree());
  rerenderFlightsList = () => rerenderWithTheme(view, flightsListTree());
  return view;
}

function syncFlightsListFromUrl() {
  rerenderFlightsList?.();
}

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(),
  refreshFlights: jest.fn(),
  refreshFlightsIfStale: jest.fn(),
  formatFlightNameForDisplay: (flightName) => {
    if (!flightName) return '';
    return String(flightName).replace(/^SSHF-/i, '');
  },
}));

const { getFlightsSorted, refreshFlights } = jest.requireMock('@/lib/flights');

const FIXTURE_FLIGHTS = [
  {
    _id: 'active-2099',
    name: 'SSHF-Spring2099',
    flight_date: '2099-04-12',
    capacity: 100,
    completed: false,
  },
  {
    _id: 'active-honor',
    name: 'SSHF-Honor99',
    flight_date: '2099-03-06',
    capacity: 180,
    completed: false,
  },
  {
    _id: 'past-2098',
    name: 'SSHF-Fall2098',
    flight_date: '2098-10-01',
    capacity: 80,
    completed: true,
  },
  {
    _id: 'past-2010',
    name: 'SSHF-Winter2010',
    flight_date: '2010-01-15',
    capacity: 120,
    completed: true,
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  urlParams = new URLSearchParams();
  mockSearchParamsGet.mockImplementation((key) => urlParams.get(key));
  mockReplace.mockImplementation((url) => {
    syncUrlParamsFromReplace(url);
    const query = urlParams.toString();
    window.history.pushState({}, '', query ? `/search-flights?${query}` : '/search-flights');
  });
  window.history.pushState({}, '', '/search-flights');
  getFlightsSorted.mockReturnValue(FIXTURE_FLIGHTS);
  refreshFlights.mockResolvedValue(FIXTURE_FLIGHTS);
});

describe('FlightsListView (#329)', () => {
  test('shows live scope counts on the Active, Past, and All switcher', () => {
    renderFlightsList();
    expect(screen.getByRole('button', { name: /Active \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Past \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /All \(4\)/ })).toBeInTheDocument();
  });

  test('defaults to active cards only without a past teaser section', () => {
    renderFlightsList();
    expect(screen.getByText(/Active & upcoming · 2 flights/i)).toBeInTheDocument();
    expect(screen.getByText(/Showing 2 of 2 flights/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Honor99/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Spring2099/ })).toBeInTheDocument();
    expect(screen.queryByText(/Past · most recent/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Winter2010')).not.toBeInTheDocument();
  });


  test('navigates via Open Roster and refreshes flights from the API', async () => {
    const user = userEvent.setup();
    renderFlightsList();

    await user.click(screen.getAllByRole('button', { name: 'Open Roster' })[0]);
    expect(mockPush).toHaveBeenCalledWith('/flights/details?id=active-honor');

    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(refreshFlights).toHaveBeenCalled();
  });

  test('switches to the full past list from the Past tab', async () => {
    const user = userEvent.setup();
    renderFlightsList();

    await user.click(screen.getByRole('button', { name: /Past \(2\)/ }));
    syncFlightsListFromUrl();
    expect(screen.getByText(/Past flights · 2 flights/i)).toBeInTheDocument();
    expect(screen.getByText('Winter2010')).toBeInTheDocument();
    expect(screen.queryByText(/Active & upcoming/i)).not.toBeInTheDocument();
  });

  test('renders a Phosphor airplane icon tile on active cards and muted tiles on past rows', async () => {
    const user = userEvent.setup();
    renderFlightsList();
    const activeCard = screen.getByRole('heading', { name: /Honor99/ }).closest('.MuiCard-root');
    expect(within(activeCard).getByRole('heading', { name: /Honor99/ })).toBeInTheDocument();
    const activeIcons = activeCard.querySelectorAll('svg');
    expect(activeIcons.length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /All \(4\)/ }));
    syncFlightsListFromUrl();
    const pastRow = screen.getByText('Fall2098').closest('[role="button"]');
    expect(pastRow).toBeInTheDocument();
    expect(pastRow.querySelector('svg')).toBeTruthy();
  });

  test('shows clear filters on the empty-results state', async () => {
    const user = userEvent.setup();
    renderFlightsList();

    await user.type(screen.getByPlaceholderText('Search flights...'), 'no-such-flight');
    await waitFor(
      () => {
        expect(mockReplace.mock.calls.some((call) => String(call[0]).includes('search=no-such-flight'))).toBe(true);
      },
      { timeout: 3000 }
    );
    syncFlightsListFromUrl();
    expect(await screen.findByText(/No flights match your search criteria/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    syncFlightsListFromUrl();
    await waitFor(() => {
      expect(screen.getByText(/Showing 4 of 4 flights/i)).toBeInTheDocument();
    });
  });
});