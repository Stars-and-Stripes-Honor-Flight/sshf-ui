/**
 * In-app link guard for unsaved stops (issue #306).
 * Side nav and the phone menu render next/link anchors. The roster renders
 * next/link anchors too. A document capture listener on the shared
 * unsaved-changes hook is the one place that can see all of them.
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { MobileNav } from '@/components/main/layout/mobile-nav';
import { SideNav } from '@/components/main/layout/vertical/side-nav';
import { SettingsContext } from '@/contexts/settings';
import { api } from '@/lib/api';
import { applyDefaultSettings } from '@/lib/settings/apply-default-settings';
import { resetApiVersionCache } from '@/lib/api-version';

import { openStopsAndStatsTab } from '../test-fixtures/flight-details-navigation';

import Page from '../page';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-214' : null),
  }),
  usePathname: () => '/flights/details',
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    updateFlight: jest.fn(),
    getPublicApiVersion: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(15000);

const sideNavItems = [
  {
    key: 'general',
    items: [{ key: 'search', title: 'Search', href: '/search' }],
  },
];

const phoneNavItems = [
  {
    key: 'general',
    items: [{ key: 'flights', title: 'Flights', href: '/search-flights' }],
  },
];

function flightDocument() {
  return {
    _id: 'flight-214',
    _rev: '3-rev',
    type: 'Flight',
    name: 'May 2026',
    flight_date: '2026-05-01',
    capacity: 40,
    completed: false,
    stops: { alpha: ['IAD', 'ANC'], bravo: ['911'] },
  };
}

function renderFlightPage({ phoneMenu = false } = {}) {
  return render(
    <SettingsContext.Provider
      value={{ settings: applyDefaultSettings({}), setSettings: () => {} }}
    >
      {phoneMenu ? null : <SideNav items={sideNavItems} />}
      {phoneMenu ? <MobileNav items={phoneNavItems} open onClose={() => {}} /> : null}
      <Page />
    </SettingsContext.Provider>
  );
}

async function editStops(user, { hidden = false } = {}) {
  await screen.findByRole('heading', { level: 4, name: 'May 2026', hidden });
  await openStopsAndStatsTab(user, { hidden });
  const stopsHeader = await screen.findByRole('button', { name: 'Stops', hidden });
  if (!hidden && stopsHeader.getAttribute('aria-expanded') !== 'true') {
    await user.click(stopsHeader);
  }
  const field = await screen.findByRole('textbox', { name: 'Alpha stop 1', hidden });
  if (hidden) {
    fireEvent.change(field, { target: { value: 'DCA' } });
    return field;
  }
  await user.clear(field);
  await user.type(field, 'DCA');
  return field;
}

describe('Flight stops link guard (issue #306)', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockPush.mockReset();
    sessionStorage.clear();
    sessionStorage.setItem('flight-stops-expanded-flight-214', 'true');
    api.getPublicApiVersion.mockResolvedValue('2.1.0');
    api.getFlight.mockResolvedValue(flightDocument());
    api.getFlightDetails.mockResolvedValue({
      flight: { name: 'May 2026', flight_date: '2026-05-01', capacity: 40 },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [
        {
          pairId: 'paired',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              id: 'vet-paired',
              type: 'Veteran',
              name_first: 'Pat',
              name_last: 'Paired',
              bus: 'Alpha1',
              seat: '1A',
              confirmed: true,
              medical_form: true,
              medical_level: 'Level 1',
              nofly: false,
            },
          ],
        },
      ],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 1, guardians: 0, veteransConfirmed: 1, guardiansConfirmed: 0, remaining: 39 },
    });
    api.updateFlight.mockResolvedValue(flightDocument());
  });

  test('opens the unsaved changes dialog when a side nav link is clicked while dirty', async () => {
    const user = userEvent.setup();
    renderFlightPage();
    await editStops(user);

    const search = screen.getByRole('link', { name: 'Search', hidden: true });
    fireEvent.click(search);

    const dialog = await screen.findByRole('dialog', { name: /unsaved changes/i });
    expect(dialog).toHaveTextContent(/unsaved changes to this flight/i);
    expect(mockPush).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('DCA');
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.click(search);
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));
    expect(mockPush).toHaveBeenCalledWith('/search');
  });

  test('opens the unsaved changes dialog when a phone menu link is clicked while dirty', async () => {
    const user = userEvent.setup();
    renderFlightPage({ phoneMenu: true });
    await editStops(user, { hidden: true });

    await user.click(screen.getByRole('link', { name: 'Flights' }));

    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Discard Changes' }));
    expect(mockPush).toHaveBeenCalledWith('/search-flights');
  });

  test('opens the unsaved changes dialog when a roster Next.js link is clicked while dirty', async () => {
    const user = userEvent.setup();
    renderFlightPage();
    await editStops(user);
    await user.click(screen.getByRole('tab', { name: /Roster/ }));

    await user.click(screen.getByRole('link', { name: 'Pat Paired' }));

    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Discard Changes' }));
    expect(mockPush).toHaveBeenCalledWith('/veterans/details?id=vet-paired');
  });

  test('follows a side nav link without a dialog when the stops are unchanged', async () => {
    renderFlightPage();
    await screen.findByRole('heading', { level: 4, name: 'May 2026' });

    const search = screen.getByRole('link', { name: 'Search', hidden: true });
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    search.dispatchEvent(event);

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(event.defaultPrevented).toBe(false);
  });
});
