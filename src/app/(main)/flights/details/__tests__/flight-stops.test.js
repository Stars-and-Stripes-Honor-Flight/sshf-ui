/**
 * Stops card on the flight details page (issue #306).
 * The card is a region named "Stops" and starts collapsed.
 * Open it with the header button "Stops", then each list uses textboxes
 * "Alpha stop N" / "Bravo stop N" and buttons "Add Alpha stop",
 * "Remove Alpha stop N", "Move Alpha stop N up", "Move Alpha stop N down"
 * (and the same for Bravo), plus "Save stops".
 */
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { FlightCreateForm } from '@/components/main/flight/flight-create-form';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { api } from '@/lib/api';

import { openStopsAndStatsTab } from '../test-fixtures/flight-details-navigation';

import Page from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-214' : null),
  }),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    updateFlight: jest.fn(),
    createFlight: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(15000);

const storedStops = {
  alpha: ['IAD', 'ANC'],
  bravo: ['911', 'MARINES'],
};

function flightDocument(overrides = {}) {
  return {
    _id: 'flight-214',
    _rev: '3-rev',
    type: 'Flight',
    name: 'May 2026',
    flight_date: '2026-05-01',
    capacity: 40,
    completed: false,
    stops: storedStops,
    ...overrides,
  };
}

function stopsRegion() {
  return screen.getByRole('region', { name: 'Stops' });
}

async function expandStops(user) {
  await openStopsAndStatsTab(user);
  const header = await screen.findByRole('button', { name: 'Stops' });
  if (header.getAttribute('aria-expanded') !== 'true') {
    await user.click(header);
  }
}

describe('Flight stops card (issue #306)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlight.mockResolvedValue(flightDocument());
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 0, guardians: 0, remaining: 40 },
    });
    api.updateFlight.mockResolvedValue(flightDocument());
  });

  test('shows the Alpha and Bravo lists from the flight document', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    const stops = stopsRegion();
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('IAD');
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 2' })).toHaveValue('ANC');
    expect(within(stops).getByRole('textbox', { name: 'Bravo stop 1' })).toHaveValue('911');
    expect(within(stops).getByRole('textbox', { name: 'Bravo stop 2' })).toHaveValue('MARINES');
    expect(api.getFlight).toHaveBeenCalledWith('flight-214');
  });

  test('adds a stop to the list that was clicked', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    await user.click(screen.getByRole('button', { name: 'Add Bravo stop' }));

    const stops = stopsRegion();
    expect(within(stops).getByRole('textbox', { name: 'Bravo stop 3' })).toHaveValue('');
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('IAD');
  });

  test('removes the chosen stop and keeps the other list', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    await user.click(screen.getByRole('button', { name: 'Remove Alpha stop 1' }));

    const stops = stopsRegion();
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('ANC');
    expect(within(stops).queryByRole('textbox', { name: 'Alpha stop 2' })).not.toBeInTheDocument();
    expect(within(stops).getByRole('textbox', { name: 'Bravo stop 1' })).toHaveValue('911');
  });

  test('reorders a list and leaves the first move-up control disabled', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    const stops = stopsRegion();
    expect(within(stops).getByRole('button', { name: 'Move Alpha stop 1 up' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Move Alpha stop 2 down' })).toBeDisabled();

    await user.click(within(stops).getByRole('button', { name: 'Move Alpha stop 2 up' }));

    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('ANC');
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 2' })).toHaveValue('IAD');
    expect(within(stops).getByRole('textbox', { name: 'Bravo stop 1' })).toHaveValue('911');
  });

  test('disables add when that list already has 10 labels', async () => {
    api.getFlight.mockResolvedValue(
      flightDocument({
        stops: {
          alpha: Array.from({ length: 10 }, (_, index) => `A${index}`),
          bravo: ['911'],
        },
      })
    );
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    const stops = stopsRegion();
    expect(within(stops).getByRole('button', { name: 'Add Alpha stop' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Add Bravo stop' })).toBeEnabled();
    expect(within(stops).getAllByRole('textbox', { name: /Alpha stop/ })).toHaveLength(10);
  });

  test('does not save a label longer than 16 characters', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.type(field, '12345678901234567');
    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(field).toBeInvalid();
    expect(api.updateFlight).not.toHaveBeenCalled();
  });

  test('hides the stops card without flights:manage', async () => {
    mockCan.mockImplementation(
      (permission) =>
        permission === PERMISSIONS.RECORDS_READ ||
        permission === PERMISSIONS.RECORDS_WRITE ||
        permission === PERMISSIONS.EXPORTS_READ
    );
    render(<Page />);

    expect(await screen.findByRole('heading', { level: 4, name: 'May 2026' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Stops' })).not.toBeInTheDocument();
  });

  test('disables the stops card when the flight is completed', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));
    render(<Page />);
    await expandStops(user);

    const stops = stopsRegion();
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 1' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Add Alpha stop' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Remove Bravo stop 1' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Move Alpha stop 2 up' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Save stops' })).toBeDisabled();
  });

  test('disables the stops card when completed is the legacy string true', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: 'true' }));
    render(<Page />);
    await expandStops(user);

    const stops = stopsRegion();
    expect(within(stops).getByRole('textbox', { name: 'Alpha stop 1' })).toBeDisabled();
    expect(within(stops).getByRole('button', { name: 'Save stops' })).toBeDisabled();
  });

  test('saves both lists through updateFlight and keeps the rest of the flight document', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(api.updateFlight).toHaveBeenCalledWith('flight-214', {
      _id: 'flight-214',
      _rev: '3-rev',
      type: 'Flight',
      name: 'May 2026',
      flight_date: '2026-05-01',
      capacity: 40,
      completed: false,
      stops: storedStops,
    });
  });

  test('keeps the untouched list when the other list changes', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await expandStops(user);

    const alpha = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(alpha);
    await user.type(alpha, 'DCA');
    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(api.updateFlight).toHaveBeenCalledWith(
      'flight-214',
      expect.objectContaining({
        _rev: '3-rev',
        name: 'May 2026',
        flight_date: '2026-05-01',
        capacity: 40,
        completed: false,
        stops: {
          alpha: ['DCA', 'ANC'],
          bravo: ['911', 'MARINES'],
        },
      })
    );
  });

  test('sends empty lists when the flight document has no stops', async () => {
    const user = userEvent.setup();
    const documentWithoutStops = flightDocument();
    delete documentWithoutStops.stops;
    api.getFlight.mockResolvedValue(documentWithoutStops);
    render(<Page />);
    await expandStops(user);

    const stops = stopsRegion();
    expect(within(stops).queryByRole('textbox')).not.toBeInTheDocument();

    await user.click(within(stops).getByRole('button', { name: 'Save stops' }));

    expect(api.updateFlight).toHaveBeenCalledWith(
      'flight-214',
      expect.objectContaining({
        _rev: '3-rev',
        stops: { alpha: [], bravo: [] },
      })
    );
    const payload = api.updateFlight.mock.calls[0][1];
    expect(payload).toHaveProperty('stops');
  });
});

describe('Flight create form does not edit stops (issue #306)', () => {
  test('does not render Alpha or Bravo stop controls', () => {
    render(<FlightCreateForm />);

    expect(screen.getByRole('button', { name: 'Create Flight' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Alpha stop' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Bravo stop' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Stops' })).not.toBeInTheDocument();
  });
});
