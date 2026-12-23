import React from 'react';
import { screen, within } from '@testing-library/react';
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

jest.mock('@/lib/flights', () => ({
  refreshFlights: jest.fn(),
  refreshFlightsIfStale: jest.fn(),
  formatFlightNameForDisplay: (flightName) => {
    if (!flightName) return '';
    return String(flightName).replace(/^SSHF-/i, '');
  },
}));

const { refreshFlights } = jest.requireMock('@/lib/flights');

const LIST_FLIGHTS = [
  {
    _id: 'flight-fictional-active-99',
    name: 'SSHF-Honor2099',
    flight_date: '2099-03-06',
    capacity: 180,
    completed: false,
    veterans: 82,
    guardians: 74,
    crew: 8,
  },
  {
    _id: 'flight-fictional-active-legacy',
    name: 'SSHF-Legacy2099',
    flight_date: '2099-04-12',
    capacity: 100,
    completed: false,
  },
  {
    _id: 'flight-fictional-past-98',
    name: 'SSHF-Autumn2098',
    flight_date: '2098-10-01',
    capacity: 180,
    completed: true,
    veterans: 86,
    guardians: 78,
    crew: 9,
  },
];

function flightsListTree() {
  return (
    <UserContext.Provider
      value={{
        user: { id: 'user-1', permissions: [] },
        error: null,
        isLoading: false,
        flightsLoading: false,
        flights: LIST_FLIGHTS,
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
  refreshFlights.mockResolvedValue(LIST_FLIGHTS);
});

describe('FlightsListView seat bar (#448)', () => {
  test('shows the seat bar on an active card and keeps Capacity when counts are missing', () => {
    renderFlightsList();

    expect(screen.getByRole('heading', { name: /Honor2099/ })).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByText(/164 \/ 180 filled/)).toBeInTheDocument();
    expect(screen.getByText(/16 open/)).toBeInTheDocument();
    expect(screen.getByText('Vets 82')).toBeInTheDocument();
    expect(screen.getByText('Grds 74')).toBeInTheDocument();
    expect(screen.getByText('Crew 8')).toBeInTheDocument();
    expect(screen.queryByText('Capacity 180')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Open Roster' })).toHaveLength(2);

    expect(screen.getByRole('heading', { name: /Legacy2099/ })).toBeInTheDocument();
    expect(screen.getByText('Capacity 100')).toBeInTheDocument();
  });

  test('shows the seat bar on a past row from the Past tab', async () => {
    const user = userEvent.setup();
    renderFlightsList();

    await user.click(screen.getByRole('button', { name: /Past \(1\)/ }));
    rerenderFlightsList?.();

    const pastRow = screen.getByRole('button', { name: /Autumn2098/ });
    expect(within(pastRow).getByRole('progressbar')).toBeInTheDocument();
    expect(within(pastRow).getByText(/173 \/ 180 filled/)).toBeInTheDocument();
    expect(within(pastRow).getByText(/7 open/)).toBeInTheDocument();
    expect(within(pastRow).getByText('Vets 86')).toBeInTheDocument();
    expect(within(pastRow).getByText('Grds 78')).toBeInTheDocument();
    expect(within(pastRow).getByText('Crew 9')).toBeInTheDocument();
    expect(pastRow).not.toHaveTextContent('Capacity 180');
    expect(within(pastRow).getByText('Completed')).toBeInTheDocument();
    expect(within(pastRow).getByText(/Oct 1, 2098/)).toBeInTheDocument();
  });
});
