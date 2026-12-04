/**
 * Failing tests for #340 — roster toolbar, plus the See Medical label.
 *
 * One toolbar row, in this order:
 *   View switcher, Issues | All (segmented, not a dropdown),
 *   full-width search with a clear button, Bus.
 * Secondary filters open from Filters. Simple picks apply immediately.
 * Active filters show a removable chip. Changing Bus does not reset Issues.
 * Training-only controls stay out of the toolbar so the row does not jump.
 */
import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';

import {
  assignmentPayload,
  expectBefore,
  flightDetailsPayload,
  mockViewport,
  readyPair,
} from '../test-fixtures/roster-screen-fixture';

import Page from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-340' : null),
  }),
  useRouter: () => ({ push: jest.fn() }),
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

jest.setTimeout(15000);

function primeApi() {
  api.getFlight.mockResolvedValue({
    _id: 'flight-340',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: false,
  });
  api.getFlightDetails.mockResolvedValue(flightDetailsPayload);
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
}

async function renderLoaded(width = 1280) {
  mockViewport(width);
  localStorage.clear();
  primeApi();
  render(<Page />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

function toolbar() {
  return screen.getByRole('toolbar', { name: 'Roster controls' });
}

function toolbarControlCount() {
  const bar = toolbar();
  return (
    within(bar).getAllByRole('button').length
    + within(bar).getAllByRole('combobox').length
    + within(bar).getAllByRole('textbox').length
  );
}

describe('Flight Details roster toolbar (#340)', () => {
  test('lays the toolbar out as View, Issues | All, search, then Bus', async () => {
    await renderLoaded();

    const bar = toolbar();
    const view = within(bar).getByRole('group', { name: 'View' });
    const scope = within(bar).getByRole('group', { name: 'Roster scope' });
    const search = within(bar).getByRole('textbox', { name: 'Search roster' });
    const bus = within(bar).getByRole('combobox', { name: 'Bus' });

    for (const label of ['Ops', 'Caller', 'Medical', 'Apparel', 'Training', 'Mail Call']) {
      expect(within(view).getByRole('button', { name: label })).toHaveAttribute('aria-pressed');
    }
    expect(within(view).getByRole('button', { name: 'Ops' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(bar).queryByRole('combobox', { name: 'Columns' })).not.toBeInTheDocument();

    const issues = within(scope).getByRole('button', { name: 'Issues' });
    const all = within(scope).getByRole('button', { name: 'All' });
    expect(issues).toHaveAttribute('aria-pressed', 'false');
    expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('option', { name: 'Issues Only' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /status/i })).not.toBeInTheDocument();

    expect(search).toHaveAttribute('placeholder', 'Search name, phone...');
    expect(bus).toHaveTextContent(/All buses/i);

    expectBefore(view, scope);
    expectBefore(scope, search);
    expectBefore(search, bus);
  });

  test('reserves the Bus filter while flight details are still loading', async () => {
    mockViewport(1280);
    localStorage.clear();
    let resolveDetails;
    api.getFlight.mockResolvedValue({
      _id: 'flight-340',
      _rev: '1-rev',
      type: 'Flight',
      name: 'Fall 2026 Flight',
      flight_date: '2026-10-17',
      capacity: 40,
      completed: false,
    });
    api.getFlightDetails.mockReturnValue(new Promise((resolve) => {
      resolveDetails = resolve;
    }));
    api.getFlightAssignments.mockResolvedValue(assignmentPayload);

    render(<Page />);

    const busWhileLoading = await screen.findByRole('combobox', { name: 'Bus' });
    expect(busWhileLoading).toHaveTextContent(/All buses/i);
    const controlsWhileLoading = toolbarControlCount();

    resolveDetails(flightDetailsPayload);

    expect(await screen.findByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Bus' })).toBe(busWhileLoading);
    expect(toolbarControlCount()).toBe(controlsWhileLoading);
  });

  test('filters to issues immediately and does not reset that choice when Bus changes', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const bar = toolbar();
    await user.click(within(bar).getByRole('button', { name: 'Issues' }));

    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ida Issue' })).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: 'Issues' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(within(bar).getByRole('combobox', { name: 'Bus' }));
    await user.click(await screen.findByRole('option', { name: 'Alpha Green' }));

    expect(within(toolbar()).getByRole('button', { name: 'Issues' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(toolbar()).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(toolbar()).getByRole('combobox', { name: 'Bus' })).toHaveTextContent('Alpha Green');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ida Issue' })).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 1/)).toBeInTheDocument();
  });

  test('clears the search text and shows a removable Bus chip', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const search = within(toolbar()).getByRole('textbox', { name: 'Search roster' });
    await user.type(search, 'Ada');
    expect(screen.queryByRole('link', { name: 'Uma Unpaired' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('combobox', { name: 'Bus' }));
    await user.click(await screen.findByRole('option', { name: 'Alpha Green' }));

    const chip = screen.getByRole('button', { name: 'Remove filter Bus: Alpha Green' });
    await user.click(chip);
    expect(screen.queryByRole('button', { name: 'Remove filter Bus: Alpha Green' })).not.toBeInTheDocument();
    expect(within(toolbar()).getByRole('combobox', { name: 'Bus' })).toHaveTextContent(/All buses/i);
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('button', { name: /^Filters/ }));
    const filters = await screen.findByRole('dialog', { name: 'Filters' });
    await user.click(within(filters).getByRole('combobox', { name: 'Crew' }));
    await user.click(await screen.findByRole('option', { name: 'Medical Team' }));
    await user.click(within(filters).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove filter Crew: Medical Team' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gus Example' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Dana District' })).not.toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('button', { name: /^Filters/ }));
    const filtersAgain = await screen.findByRole('dialog', { name: 'Filters' });
    await user.click(within(filtersAgain).getByRole('combobox', { name: 'Caller' }));
    await user.click(await screen.findByRole('option', { name: 'Pat Caller' }));
    await user.click(within(filtersAgain).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove filter Caller: Pat Caller' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Uma Unpaired' })).not.toBeInTheDocument();
  });

  test('keeps the toolbar control count stable when switching to Training', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const before = toolbarControlCount();
    await user.click(within(toolbar()).getByRole('button', { name: 'Training' }));

    expect(toolbarControlCount()).toBe(before);
    expect(within(toolbar()).queryByRole('combobox', { name: 'Training type' })).not.toBeInTheDocument();
    expect(within(toolbar()).queryByRole('button', { name: 'Guardians focus' })).not.toBeInTheDocument();
    expect(within(toolbar()).queryByRole('button', { name: 'Missing mail only' })).not.toBeInTheDocument();
  });

  test('opens secondary filters in a dialog on desktop and a bottom sheet at 390px', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await user.click(within(toolbar()).getByRole('button', { name: /^Filters/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Filters' });
    expect(within(dialog).getByRole('combobox', { name: 'Crew' })).toBeInTheDocument();
    expect(within(dialog).getByRole('combobox', { name: 'Caller' })).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute('data-presentation', 'bottom-sheet');

    cleanup();
    mockViewport(390);
    render(<Page />);
    expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
    const mobileFilters = within(screen.getByRole('toolbar', { name: 'Roster controls' })).getAllByRole('button', { name: /^Filters/ });
    await user.click(mobileFilters[mobileFilters.length - 1]);
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    expect(sheet).toHaveAttribute('data-presentation', 'bottom-sheet');
    expect(within(sheet).getByRole('combobox', { name: 'Crew' })).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: 'Show 4' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
  });

  test('No guardian is a status chip outside the filters sheet, applies immediately, and clears with the result strip', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const roles = ['checkbox', 'switch', 'button'];
    const control = roles.map((role) => screen.queryByRole(role, { name: 'No guardian' })).find(Boolean);
    expect(control).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();

    await user.click(control);

    expect(screen.getByText(/Showing 2/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ida Issue' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove filter No guardian' })).not.toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('sshf.flightRosterControls.v1.flight-340'));
      expect(saved.noGuardianOnly).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Showing 4/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('sshf.flightRosterControls.v1.flight-340'));
      expect(saved.noGuardianOnly).toBe(false);
    });
  });

  test('shows a Showing count and a Clear control that resets filters', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    expect(screen.queryByText('Pairs on flight')).not.toBeInTheDocument();
    expect(screen.queryByText('Needs Attention')).not.toBeInTheDocument();
    expect(screen.queryByText('In current view')).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 4/)).toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('button', { name: 'Issues' }));
    expect(screen.getByText(/Showing 3/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Showing 4/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(within(toolbar()).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('names the training column See Medical', () => {
    mockViewport(1280);
    render(
      <FlightDetailsGrid
        pairs={[readyPair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-340"
        flightName="Fall 2026 Flight"
        activityPreset={ACTIVITY_PRESETS.TRAINING}
      />
    );

    expect(screen.getByRole('columnheader', { name: 'See Medical' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'See Doc' })).not.toBeInTheDocument();
  });
});
