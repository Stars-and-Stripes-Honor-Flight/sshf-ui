import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { FlightsListView } from '../flights-list-view';
import { renderWithTheme } from '@/test/theme-render';

/**
 * Fixed "today" for Upcoming vs Past. A flight on this date is upcoming.
 * Anything earlier is past, whether or not it is marked completed.
 */
const TODAY = new Date('2026-10-01T15:00:00Z');

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ replace: jest.fn(), push: jest.fn() })),
  useSearchParams: () => ({ get: () => null }),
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
const { useRouter } = jest.requireMock('next/navigation');

function flight({ id, name, flight_date, completed, veterans, guardians, capacity = 85 }) {
  return {
    _id: id,
    type: 'Flight',
    name,
    flight_date,
    capacity,
    completed,
    counts: {
      veterans,
      guardians,
      remaining: capacity - veterans,
    },
  };
}

const fallFlight = flight({
  id: 'flight-fall-2026',
  name: 'Fall 2026',
  flight_date: '2026-10-17',
  completed: false,
  veterans: 78,
  guardians: 72,
});

const todayFlight = flight({
  id: 'flight-today-2026',
  name: 'Today Mission',
  flight_date: '2026-10-01',
  completed: false,
  veterans: 10,
  guardians: 8,
  capacity: 40,
});

const holidayFlight = flight({
  id: 'flight-holiday-2026',
  name: 'Holiday 2026',
  flight_date: '2026-12-19',
  completed: true,
  veterans: 8,
  guardians: 5,
});

const juneFlight = flight({
  id: 'flight-june-2026',
  name: 'June Past 2026',
  flight_date: '2026-06-13',
  completed: true,
  veterans: 80,
  guardians: 70,
});

const activePastFlight = flight({
  id: 'flight-active-past',
  name: 'August Still Open',
  flight_date: '2026-08-01',
  completed: false,
  veterans: 20,
  guardians: 12,
});

const spring2025 = flight({
  id: 'flight-spring-2025',
  name: 'Spring 2025',
  flight_date: '2025-04-12',
  completed: true,
  veterans: 60,
  guardians: 55,
});

const catalog = [fallFlight, todayFlight, holidayFlight, juneFlight, activePastFlight, spring2025];

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function renderList() {
  getFlightsSorted.mockReturnValue(catalog);
  return renderWithTheme(<FlightsListView />);
}

function cardFor(name) {
  const heading = screen.getByRole('heading', { name });
  const card = heading.closest('.MuiCard-root');
  return within(card);
}

describe('Flights list grouping and filters (#329)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: TODAY });
    installMatchMedia(false);
    localStorage.clear();
    getFlightsSorted.mockReset();
    refreshFlights.mockReset();
    useRouter.mockReturnValue({ replace: jest.fn(), push: jest.fn() });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('shows upcoming flights, including a flight dated today, and hides past flights', () => {
    renderList();

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Today Mission' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Holiday 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
  });

  test('labels the Upcoming group with its count and lists the soonest flight first', () => {
    renderList();

    expect(screen.getByRole('button', { name: /^Upcoming\b/ })).toHaveAccessibleName(/3/);
    const upcomingHeading = screen.getByRole('heading', { name: /upcoming/i });
    expect(upcomingHeading).toHaveTextContent(/3/);

    const soonest = screen.getByRole('heading', { name: 'Today Mission' });
    const later = screen.getByRole('heading', { name: 'Holiday 2026' });
    expect(soonest.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('shows only past flights after choosing Past, including an active flight whose date has passed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderList();

    await user.click(screen.getByRole('button', { name: /^Past\b/ }));

    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Today Mission' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
  });

  test('shows upcoming flights before past flights when All is selected', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderList();

    await user.click(screen.getByRole('button', { name: /^All \(/ }));

    const upcoming = screen.getByRole('heading', { name: 'Fall 2026' });
    const past = screen.getByRole('heading', { name: 'June Past 2026' });
    expect(upcoming).toBeInTheDocument();
    expect(past).toBeInTheDocument();
    expect(upcoming.compareDocumentPosition(past) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('filters the visible flights by year and still hides other years', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderList();

    await user.click(screen.getByRole('button', { name: /^All \(/ }));
    await user.click(screen.getByRole('combobox', { name: /year/i }));
    await user.click(screen.getByRole('option', { name: '2025' }));

    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
  });

  test('narrows a year with the name search and keeps the Active status filter', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderList();

    await user.click(screen.getByRole('button', { name: /^All \(/ }));
    await user.click(screen.getByRole('combobox', { name: /year/i }));
    await user.click(screen.getByRole('option', { name: '2026' }));
    await user.click(screen.getByRole('button', { name: 'Active' }));
    await user.type(screen.getByRole('textbox', { name: /search flights by name/i }), 'Fall');
    jest.advanceTimersByTime(300);

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Today Mission' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
  });

  test('keeps the Active status filter from treating a past open flight as upcoming', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderList();

    await user.click(screen.getByRole('button', { name: 'Active' }));

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
  });

  test('refreshes from the server and still shows only upcoming flights', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const refreshed = [
      flight({
        id: 'flight-refreshed-upcoming',
        name: 'Refreshed Upcoming',
        flight_date: '2026-11-07',
        completed: false,
        veterans: 64,
        guardians: 58,
      }),
      flight({
        id: 'flight-refreshed-past',
        name: 'Refreshed Past',
        flight_date: '2026-05-02',
        completed: true,
        veterans: 40,
        guardians: 30,
      }),
    ];
    refreshFlights.mockResolvedValue(refreshed);
    renderList();
    getFlightsSorted.mockReturnValue(refreshed);

    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByRole('heading', { name: 'Refreshed Upcoming' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Refreshed Past' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
  });

  test('opens the flight roster from the card', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const push = jest.fn();
    useRouter.mockReturnValue({ replace: jest.fn(), push });
    renderList();

    const card = cardFor('Fall 2026');
    await user.click(card.getByRole('button', { name: 'Open Roster' }));

    expect(push).toHaveBeenCalledWith('/flights/details?id=flight-fall-2026');
  });

  test('shows veteran and guardian seat bars and seats remaining on an upcoming card', () => {
    renderList();

    const card = cardFor('Fall 2026');
    expect(card.getByRole('progressbar', { name: 'Veterans' })).toHaveAttribute('aria-valuenow', '78');
    expect(card.getByRole('progressbar', { name: 'Veterans' })).toHaveAttribute('aria-valuemax', '85');
    expect(card.getByRole('progressbar', { name: 'Guardians' })).toHaveAttribute('aria-valuenow', '72');
    expect(card.getByText('78 / 85')).toBeInTheDocument();
    expect(card.getByText('72 / 85')).toBeInTheDocument();
    expect(card.getByText('7 veteran seats left')).toBeInTheDocument();
  });

  test('on a phone, previews past flights behind View all instead of listing every past card', async () => {
    installMatchMedia(true);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderList();

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view all/i }));

    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
  });
});
