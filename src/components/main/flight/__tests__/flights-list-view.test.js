import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { FlightsListView } from '../flights-list-view';
import { renderWithTheme } from '@/test/theme-render';

const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  useSearchParams: () => ({
    get: (key) => {
      const values = {
        search: null,
        status: null,
        year: null,
        scope: null,
      };
      return values[key];
    },
  }),
}));

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(),
  refreshFlights: jest.fn(),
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
  getFlightsSorted.mockReturnValue(FIXTURE_FLIGHTS);
  refreshFlights.mockResolvedValue(FIXTURE_FLIGHTS);
});

describe('FlightsListView (#329)', () => {
  test('shows live scope counts on the Active, Past, and All switcher', () => {
    renderWithTheme(<FlightsListView />);
    expect(screen.getByRole('button', { name: /Active flights \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Past flights \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /All flights \(4\)/ })).toBeInTheDocument();
  });

  test('defaults to active cards only without a past teaser section', () => {
    renderWithTheme(<FlightsListView />);
    expect(screen.getByText(/Active & upcoming · 2 flights/i)).toBeInTheDocument();
    expect(screen.getByText(/Showing 2 of 2 flights/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Honor99/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Spring2099/ })).toBeInTheDocument();
    expect(screen.queryByText(/Past · most recent/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Winter2010')).not.toBeInTheDocument();
  });

  test('filters by search, year, and status and offers clear filters when empty', async () => {
    const user = userEvent.setup();
    renderWithTheme(<FlightsListView />);

    await user.type(screen.getByPlaceholderText('Search flights...'), 'Honor99');
    expect(await screen.findByText(/Showing 1 of 2 flights/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Honor99/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Spring2099/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(screen.getByText(/Showing 4 of 4 flights/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Status: All/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Completed' }));
    expect(screen.getByText(/Showing 2 of 2 flights/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Past flights \(2\)/ })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /Year: All years/i }));
    await user.click(screen.getByRole('menuitem', { name: '2098' }));
    await waitFor(() => {
      expect(screen.getByText(/Showing 1 of 1 flight(?!s)/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Fall2098')).toBeInTheDocument();
  });

  test('navigates via Open Roster and refreshes flights from the API', async () => {
    const user = userEvent.setup();
    renderWithTheme(<FlightsListView />);

    await user.click(screen.getAllByRole('button', { name: 'Open Roster' })[0]);
    expect(mockPush).toHaveBeenCalledWith('/flights/details?id=active-honor');

    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(refreshFlights).toHaveBeenCalled();
  });

  test('switches to the full past list from the Past tab', async () => {
    const user = userEvent.setup();
    renderWithTheme(<FlightsListView />);

    await user.click(screen.getByRole('button', { name: /Past flights \(2\)/ }));
    expect(screen.getByText(/Past flights · 2 flights/i)).toBeInTheDocument();
    expect(screen.getByText('Winter2010')).toBeInTheDocument();
    expect(screen.queryByText(/Active & upcoming/i)).not.toBeInTheDocument();
  });

  test('renders a Phosphor airplane icon tile on active cards and muted tiles on past rows', async () => {
    const user = userEvent.setup();
    renderWithTheme(<FlightsListView />);
    const activeCard = screen.getByRole('heading', { name: /Honor99/ }).closest('.MuiCard-root');
    expect(within(activeCard).getByRole('heading', { name: /Honor99/ })).toBeInTheDocument();
    const activeIcons = activeCard.querySelectorAll('svg');
    expect(activeIcons.length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /All flights \(4\)/ }));
    const pastRow = screen.getByText('Fall2098').closest('[role="button"]');
    expect(pastRow).toBeInTheDocument();
    expect(pastRow.querySelector('svg')).toBeTruthy();
  });

  test('shows clear filters on the empty-results state', async () => {
    const user = userEvent.setup();
    renderWithTheme(<FlightsListView />);

    await user.type(screen.getByPlaceholderText('Search flights...'), 'no-such-flight');
    expect(await screen.findByText(/No flights match your search criteria/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    await waitFor(() => {
      expect(screen.getByText(/Showing 4 of 4 flights/i)).toBeInTheDocument();
    });
  });
});