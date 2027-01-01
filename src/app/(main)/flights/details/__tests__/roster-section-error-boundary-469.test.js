/**
 * Issue #469 — a roster render crash stays inside Flight Details so the
 * header and section tabs remain usable. Fixture names are fictional.
 */
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { logger } from '@/lib/default-logger';

import Page from '../page';
import {
  assignmentPayload,
  flightDetailsPayload,
  mockViewport,
} from '../test-fixtures/roster-screen-fixture';

let rosterShouldThrow = true;

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-469' : null),
  }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/flights/details',
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    runReport: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.mock('@/lib/default-logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

jest.mock('@/components/main/flight/flight-roster-section', () => ({
  FlightRosterSection: () => {
    if (rosterShouldThrow) {
      throw new Error('roster render failed for Casey Quinn');
    }
    return <div>Roster recovered</div>;
  },
}));

jest.setTimeout(15000);

async function renderLoaded() {
  mockViewport(1280);
  localStorage.clear();
  api.getFlight.mockResolvedValue({
    _id: 'flight-469',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Spring 2027 Sample Flight',
    flight_date: '2027-04-17',
    capacity: 40,
    completed: false,
    stops: { alpha: ['BWI'], bravo: [] },
  });
  api.getFlightDetails.mockResolvedValue({
    ...flightDetailsPayload,
    flight: {
      ...flightDetailsPayload.flight,
      name: 'Spring 2027 Sample Flight',
      flight_date: '2027-04-17',
    },
  });
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);

  render(<Page />);
  expect(await screen.findByRole('heading', { name: /Spring 2027 Sample Flight/ })).toBeInTheDocument();
}

describe('Flight Details roster section boundary (#469)', () => {
  beforeEach(() => {
    rosterShouldThrow = true;
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('keeps the flight header and tabs when the roster throws', async () => {
    await renderLoaded();

    expect(screen.getByRole('heading', { name: /Spring 2027 Sample Flight/ })).toBeInTheDocument();
    const tabs = screen.getByRole('tablist', { name: 'Flight details sections' });
    expect(within(tabs).getByRole('tab', { name: /Roster/ })).toBeInTheDocument();
    expect(within(tabs).getByRole('tab', { name: /Assignments & Bus Check/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'This section couldn’t be displayed' })).toBeInTheDocument();
    expect(
      screen.getByText('Something went wrong while showing the roster. The rest of the page still works.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Flights' })).toHaveAttribute('href', '/search-flights');
    expect(screen.queryByText(/Casey Quinn/)).not.toBeInTheDocument();
    expect(logger.error).toHaveBeenCalled();
  });

  test('lets the user open another Flight Details tab after a roster crash', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.click(screen.getByRole('tab', { name: /Assignments & Bus Check/ }));
    expect(screen.getByRole('tab', { name: /Assignments & Bus Check/ })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByRole('heading', { name: /Spring 2027 Sample Flight/ })).toBeInTheDocument();
  });

  test('retries the roster section without leaving Flight Details', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    rosterShouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Roster recovered')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Spring 2027 Sample Flight/ })).toBeInTheDocument();
  });
});
