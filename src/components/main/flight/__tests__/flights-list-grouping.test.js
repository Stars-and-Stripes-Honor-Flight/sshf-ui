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
const TODAY = new Date('2026-10-01T12:00:00Z');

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

function flight({ id, name, flight_date, completed, capacity = 85 }) {
  return {
    _id: id,
    type: 'Flight',
    name,
    flight_date,
    capacity,
    completed,
  };
}

const fallFlight = flight({
  id: 'flight-fall-2026',
  name: 'Fall 2026',
  flight_date: '2026-10-17',
  completed: false,
});

const todayFlight = flight({
  id: 'flight-today-2026',
  name: 'Today Mission',
  flight_date: '2026-10-01',
  completed: false,
});

const holidayFlight = flight({
  id: 'flight-holiday-2026',
  name: 'Holiday 2026',
  flight_date: '2026-12-19',
  completed: true,
});

const juneFlight = flight({
  id: 'flight-june-2026',
  name: 'June Past 2026',
  flight_date: '2026-06-13',
  completed: true,
});

const activePastFlight = flight({
  id: 'flight-active-past',
  name: 'August Still Open',
  flight_date: '2026-08-01',
  completed: false,
});

const spring2025 = flight({
  id: 'flight-spring-2025',
  name: 'Spring 2025',
  flight_date: '2025-04-12',
  completed: true,
});

const catalog = [fallFlight, todayFlight, holidayFlight, juneFlight, activePastFlight, spring2025];

/**
 * Evaluate min-width / max-width queries against a viewport width.
 * `matches: true` for every query is not enough: MUI `down('sm')` is a max-width query.
 */
function installMatchMedia(widthPx) {
  window.matchMedia = jest.fn().mockImplementation((query) => {
    const min = query.match(/min-width:\s*(\d+(?:\.\d+)?)px/);
    const max = query.match(/max-width:\s*(\d+(?:\.\d+)?)px/);
    let matches = false;
    if (min && max) {
      matches = widthPx >= Number(min[1]) && widthPx <= Number(max[1]);
    } else if (min) {
      matches = widthPx >= Number(min[1]);
    } else if (max) {
      matches = widthPx <= Number(max[1]);
    }
    return {
      matches,
      media: query,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    };
  });
}

function renderList(flights = catalog) {
  getFlightsSorted.mockReturnValue(flights);
  return renderWithTheme(<FlightsListView />);
}

function cardFor(name) {
  const heading = screen.getByRole('heading', { name });
  const card = heading.closest('.MuiCard-root');
  return { card, view: within(card) };
}

function userWithTimers() {
  return userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
}

function scopeButton(name) {
  if (name === 'All') {
    return screen.getByRole('button', { name: /^All \(/ });
  }
  return screen.getByRole('button', { name: new RegExp(`^${name}\\b`) });
}

function expectPressed(button) {
  const pressed = button.getAttribute('aria-pressed') === 'true';
  const selected = button.getAttribute('aria-selected') === 'true';
  expect(pressed || selected).toBe(true);
}

function expectNotPressed(button) {
  const pressed = button.getAttribute('aria-pressed') === 'true';
  const selected = button.getAttribute('aria-selected') === 'true';
  expect(pressed || selected).toBe(false);
}

describe('Flights list grouping and filters (#329)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: TODAY });
    installMatchMedia(1280);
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

    const { card } = cardFor('Fall 2026');
    expect(card.parentElement).toHaveStyle({ display: 'grid' });

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Today Mission' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Holiday 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
  });

  test('labels Upcoming, Past, and All with counts and lists the soonest flight first', () => {
    renderList();

    const upcoming = scopeButton('Upcoming');
    expect(upcoming).toHaveAccessibleName(/3/);
    expectPressed(upcoming);
    expect(scopeButton('Past')).toHaveAccessibleName(/3/);
    expect(scopeButton('All')).toHaveAccessibleName(/6/);

    const upcomingHeading = screen.getByRole('heading', { name: /upcoming/i });
    expect(upcomingHeading).toHaveTextContent(/3/);

    const soonest = screen.getByRole('heading', { name: 'Today Mission' });
    const later = screen.getByRole('heading', { name: 'Holiday 2026' });
    expect(soonest.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('keeps Year and the scope controls off the status-chip row', () => {
    renderList();

    const year = screen.getByRole('combobox', { name: /year/i });
    const upcoming = scopeButton('Upcoming');
    const statusRow = screen.getByRole('button', { name: 'Completed' }).parentElement;
    expect(year.parentElement).not.toBe(statusRow);
    expect(upcoming.parentElement).not.toBe(statusRow);
    expect(statusRow).toHaveStyle({ flexWrap: 'nowrap', overflowX: 'auto' });
  });

  test('shows only past flights after choosing Past, including an active flight whose date has passed', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('Past'));

    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Today Mission' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
  });

  test('shows upcoming flights before past flights when All is selected', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));

    const upcoming = screen.getByRole('heading', { name: 'Fall 2026' });
    const past = screen.getByRole('heading', { name: 'June Past 2026' });
    expect(upcoming).toBeInTheDocument();
    expect(past).toBeInTheDocument();
    expect(upcoming.compareDocumentPosition(past) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('defaults Year to all years and keeps Upcoming when a year is picked', async () => {
    const user = userWithTimers();
    renderList();

    const year = screen.getByRole('combobox', { name: /year/i });
    expect(year).toHaveTextContent(/all/i);
    expectPressed(scopeButton('Upcoming'));

    await user.click(year);
    await user.click(screen.getByRole('option', { name: '2026' }));

    expectPressed(scopeButton('Upcoming'));
    expectNotPressed(scopeButton('All'));
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Today Mission' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Holiday 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
  });

  test('filters by year on its own', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));
    await user.click(screen.getByRole('combobox', { name: /year/i }));
    await user.click(screen.getByRole('option', { name: '2025' }));

    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
  });

  test('filters by name on its own', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));
    await user.type(screen.getByRole('textbox', { name: /search flights by name/i }), 'Mission');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.getByRole('heading', { name: 'Today Mission' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'August Still Open' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
  });

  test('filters All plus year 2026 plus Active without dropping a past open flight', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));
    await user.click(screen.getByRole('combobox', { name: /year/i }));
    await user.click(screen.getByRole('option', { name: '2026' }));
    await user.click(screen.getByRole('button', { name: 'Active' }));

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Today Mission' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });

  test('keeps a past open flight under Past when Active is applied in All', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));
    await user.click(screen.getByRole('button', { name: 'Active' }));

    const pastHeading = screen.getByRole('heading', { name: /^past\b/i });
    const august = screen.getByRole('heading', { name: 'August Still Open' });
    const fall = screen.getByRole('heading', { name: 'Fall 2026' });
    expect(fall.compareDocumentPosition(pastHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(pastHeading.compareDocumentPosition(august) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Today Mission' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Holiday 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
  });

  test('offers view-past from an empty Upcoming group and no Clear filters', async () => {
    const user = userWithTimers();
    renderList([juneFlight, spring2025]);

    const status = screen.getByRole('status');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();

    await user.click(within(status).getByRole('button', { name: /past/i }));

    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
  });

  test('resets year, status, and search from Clear filters inside an empty filtered result', async () => {
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));
    await user.click(screen.getByRole('combobox', { name: /year/i }));
    await user.click(screen.getByRole('option', { name: '2025' }));
    await user.click(screen.getByRole('button', { name: 'Completed' }));
    const search = screen.getByRole('textbox', { name: /search flights by name/i });
    await user.type(search, 'zzzz');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    const status = screen.getByRole('status');
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
    await user.click(within(status).getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByRole('combobox', { name: /year/i })).toHaveTextContent(/all/i);
    expect(screen.getByRole('textbox', { name: /search flights by name/i })).toHaveValue('');
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Holiday 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('refreshes from the server and still shows only upcoming flights', async () => {
    const user = userWithTimers();
    const refreshed = [
      flight({
        id: 'flight-refreshed-upcoming',
        name: 'Refreshed Upcoming',
        flight_date: '2026-11-07',
        completed: false,
      }),
      flight({
        id: 'flight-refreshed-past',
        name: 'Refreshed Past',
        flight_date: '2026-05-02',
        completed: true,
      }),
    ];
    refreshFlights.mockResolvedValue(refreshed);
    renderList();
    getFlightsSorted.mockReturnValue(refreshed);

    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });

    expect(refreshFlights).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Refreshed Upcoming' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Refreshed Past' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fall 2026' })).not.toBeInTheDocument();
  });

  test('opens the flight roster from the card', async () => {
    const user = userWithTimers();
    const push = jest.fn();
    useRouter.mockReturnValue({ replace: jest.fn(), push });
    renderList();

    const { view } = cardFor('Fall 2026');
    await user.click(view.getByRole('button', { name: 'Open Roster' }));

    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/flights/details?id=flight-fall-2026');
  });

  test('on a phone, Upcoming previews the newest past flight behind View all N', async () => {
    installMatchMedia(390);
    const user = userWithTimers();
    renderList();

    expectPressed(scopeButton('Upcoming'));
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    const pastHeading = screen.getByRole('heading', { name: /^past\b/i });
    const august = screen.getByRole('heading', { name: 'August Still Open' });
    expect(pastHeading.compareDocumentPosition(august) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^view all 3\b/i }));

    expectPressed(scopeButton('Upcoming'));
    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    const { card } = cardFor('June Past 2026');
    expect(card).toHaveFocus();
  });

  test('on a phone, View all N counts past flights that match the year filter', async () => {
    installMatchMedia(390);
    const user = userWithTimers();
    renderList();

    await user.click(screen.getByRole('combobox', { name: /year/i }));
    await user.click(screen.getByRole('option', { name: '2026' }));

    expectPressed(scopeButton('Upcoming'));
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    const pastHeading = screen.getByRole('heading', { name: /^past\b/i });
    const august = screen.getByRole('heading', { name: 'August Still Open' });
    expect(pastHeading.compareDocumentPosition(august) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^view all 2\b/i })).toBeInTheDocument();
  });

  test('on a phone, All shows only the newest past card until View all', async () => {
    installMatchMedia(390);
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));

    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'June Past 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spring 2025' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view all/i }));

    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    const { card } = cardFor('June Past 2026');
    expect(card).toHaveFocus();
  });

  test('activates View all from the keyboard', async () => {
    installMatchMedia(390);
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));
    const viewAll = screen.getByRole('button', { name: /view all/i });
    viewAll.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    const { card } = cardFor('June Past 2026');
    expect(card).toHaveFocus();
  });

  test('on a desktop width, All lists every past flight and has no View all control', async () => {
    installMatchMedia(1280);
    const user = userWithTimers();
    renderList();

    await user.click(scopeButton('All'));

    expect(screen.getByRole('heading', { name: 'August Still Open' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'June Past 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spring 2025' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fall 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /view all/i })).not.toBeInTheDocument();
  });
});
