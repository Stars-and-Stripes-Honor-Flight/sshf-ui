/**
 * Follow-up tests for the flight stops card (issue #306).
 * Collapse matches FlightStatsSection: accordion header, aria-expanded,
 * id flight-stops-header, aria-controls flight-stops-content, and
 * sessionStorage key flight-stops-expanded-<flightId>, default collapsed.
 * Unsaved edits show a status named "Unsaved changes" in that header.
 * Leaving uses the existing unsaved-changes dialog (entity "flight").
 */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';

import Page from '../page';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-214' : null),
  }),
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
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

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(15000);

const STORAGE_KEY = 'flight-stops-expanded-flight-214';

function flightDocument(overrides = {}) {
  return {
    _id: 'flight-214',
    _rev: '3-rev',
    type: 'Flight',
    name: 'May 2026',
    flight_date: '2026-05-01',
    capacity: 40,
    completed: false,
    stops: {
      alpha: ['IAD', 'ANC'],
      bravo: ['911', 'MARINES'],
    },
    ...overrides,
  };
}

function beforeUnloadAdds(addSpy) {
  return addSpy.mock.calls.filter(([type]) => type === 'beforeunload');
}

async function renderLoadedPage() {
  render(<Page />);
  await screen.findByRole('heading', { level: 4, name: 'May 2026' });
}

async function editAlphaStop(user, value) {
  const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
  await user.clear(field);
  await user.type(field, value);
  return field;
}

describe('Flight stops card collapse (issue #306)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    mockPush.mockReset();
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

  test('defaults to collapsed and hides the stop lists and controls', async () => {
    await renderLoadedPage();

    const header = screen.getByRole('button', { name: 'Stops' });
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(header).toHaveAttribute('id', 'flight-stops-header');
    expect(header).toHaveAttribute('aria-controls', 'flight-stops-content');
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1', hidden: true })).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Add Alpha stop', hidden: true })).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Save stops', hidden: true })).not.toBeVisible();
  });

  test('expands and collapses from the Stops header', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    const header = screen.getByRole('button', { name: 'Stops' });
    await user.click(header);

    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Bravo stop 1' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save stops' })).toBeVisible();

    await user.click(header);

    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1', hidden: true })).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Add Bravo stop', hidden: true })).not.toBeVisible();
  });

  test('persists the expanded state for this flight', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    await user.click(screen.getByRole('button', { name: 'Stops' }));

    await waitFor(() => {
      expect(sessionStorage.getItem(STORAGE_KEY)).toBe('true');
    });
  });

  test('restores an expanded stops card from sessionStorage', async () => {
    sessionStorage.setItem(STORAGE_KEY, 'true');
    await renderLoadedPage();

    const header = screen.getByRole('button', { name: 'Stops' });
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1' })).toBeVisible();
  });

  test('stays collapsed when a different flight stored an expanded stops card', async () => {
    sessionStorage.setItem('flight-stops-expanded-other-flight', 'true');
    await renderLoadedPage();

    expect(screen.getByRole('button', { name: 'Stops' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1', hidden: true })).not.toBeVisible();
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('Flight stops unsaved changes (issue #306)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(STORAGE_KEY, 'true');
    mockPush.mockReset();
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

  test('shows an unsaved changes indicator after an edit', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    expect(screen.queryByRole('status', { name: 'Unsaved changes' })).not.toBeInTheDocument();

    await editAlphaStop(user, 'DCA');

    expect(screen.getByRole('status', { name: 'Unsaved changes' })).toBeVisible();
  });

  test('clears the indicator after a successful save', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    await editAlphaStop(user, 'DCA');
    expect(screen.getByRole('status', { name: 'Unsaved changes' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    await waitFor(() => {
      expect(screen.queryByRole('status', { name: 'Unsaved changes' })).not.toBeInTheDocument();
    });
    expect(api.updateFlight).toHaveBeenCalled();
  });

  test('clears the indicator after the lists match the saved labels', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    await editAlphaStop(user, 'DCA');
    expect(screen.getByRole('status', { name: 'Unsaved changes' })).toBeVisible();

    await editAlphaStop(user, 'IAD');

    expect(screen.queryByRole('status', { name: 'Unsaved changes' })).not.toBeInTheDocument();
  });

  test('keeps the unsaved changes indicator in the header while collapsed', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    await editAlphaStop(user, 'DCA');

    const header = screen.getByRole('button', { name: /Stops/ });
    expect(within(header).getByRole('status', { name: 'Unsaved changes' })).toBeVisible();

    await user.click(header);

    expect(screen.getByRole('textbox', { name: 'Alpha stop 1', hidden: true })).not.toBeVisible();
    expect(within(header).getByRole('status', { name: 'Unsaved changes' })).toBeVisible();
  });

  test('registers beforeunload only while the stops are dirty', async () => {
    const user = userEvent.setup();
    const addSpy = jest.spyOn(window, 'addEventListener');
    const removeSpy = jest.spyOn(window, 'removeEventListener');
    await renderLoadedPage();

    expect(beforeUnloadAdds(addSpy)).toHaveLength(0);

    await editAlphaStop(user, 'DCA');

    await waitFor(() => {
      expect(beforeUnloadAdds(addSpy).length).toBeGreaterThan(0);
    });

    const handler = beforeUnloadAdds(addSpy).at(-1)[1];
    const event = new Event('beforeunload', { cancelable: true });
    const result = handler(event);
    expect(event.defaultPrevented || event.returnValue === '' || result === '').toBe(true);

    await editAlphaStop(user, 'IAD');

    await waitFor(() => {
      expect(removeSpy.mock.calls.some(([type]) => type === 'beforeunload')).toBe(true);
    });
    expect(beforeUnloadAdds(addSpy).length).toBe(removeSpy.mock.calls.filter(([type]) => type === 'beforeunload').length);

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  test('opens the unsaved changes dialog on browser back while dirty', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();
    await editAlphaStop(user, 'DCA');

    window.dispatchEvent(new PopStateEvent('popstate'));

    const dialog = await screen.findByRole('dialog', { name: /unsaved changes/i });
    expect(within(dialog).getByText(/unsaved changes to this flight/i)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  test('stays on Cancel and leaves on Discard Changes', async () => {
    const user = userEvent.setup();
    const back = jest.spyOn(window.history, 'back').mockImplementation(() => {});
    await renderLoadedPage();
    await editAlphaStop(user, 'DCA');

    window.dispatchEvent(new PopStateEvent('popstate'));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(back).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('DCA');

    window.dispatchEvent(new PopStateEvent('popstate'));
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => {
      const left = back.mock.calls.length > 0 || mockPush.mock.calls.length > 0;
      expect(left).toBe(true);
    });

    back.mockRestore();
  });

  test('does not warn on browser back when the stops are unchanged', async () => {
    const back = jest.spyOn(window.history, 'back').mockImplementation(() => {});
    await renderLoadedPage();

    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    await waitFor(() => {
      const left = back.mock.calls.length > 0 || mockPush.mock.calls.length > 0;
      expect(left).toBe(true);
    });

    back.mockRestore();
  });
});
