import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';

import { openStopsAndStatsTab } from '../test-fixtures/flight-details-navigation';

import Page from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-caption' : null),
  }),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    updateFlight: jest.fn(),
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

function flightDocument(flightDate) {
  return {
    _id: 'flight-caption',
    _rev: '1-rev',
    type: 'Flight',
    name: 'May 2027',
    flight_date: flightDate,
    capacity: 40,
    completed: false,
    stops: { alpha: ['IAD'], bravo: [] },
  };
}

function prime(flightDate) {
  const document = flightDocument(flightDate);
  api.getFlight.mockResolvedValue(document);
  api.getFlightDetails.mockResolvedValue({
    flight: {
      name: document.name,
      flight_date: flightDate,
      capacity: 40,
      completed: false,
    },
    stats: { flight: {}, tours: {}, buses: {} },
    pairs: [],
  });
  api.getFlightAssignments.mockResolvedValue({
    counts: {
      veterans: 0,
      guardians: 0,
      veteransConfirmed: 0,
      guardiansConfirmed: 0,
      remaining: 40,
    },
  });
}

async function visibleCaption(expected) {
  const button = await screen.findByRole('button', { name: 'Complete Flight' });
  expect(button).toBeDisabled();
  const describedBy = button.getAttribute('aria-describedby');
  expect(describedBy).toBeTruthy();
  const caption = document.getElementById(describedBy.split(/\s+/)[0]);
  expect(caption).not.toBeNull();
  expect(caption).toBeVisible();
  expect(caption).toHaveTextContent(expected);
}

describe('Complete Flight disabled caption', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: /min-width:\s*900px/.test(query),
      media: query,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));
  });

  test('shows a visible date caption before the flight date', async () => {
    const flightDate = '2027-05-15';
    prime(flightDate);
    render(<Page />);

    const formatted = dayjs(flightDate).startOf('day').format('MMM D, YYYY');
    await visibleCaption(`Available after the flight date (${formatted}).`);
  });

  test('shows a visible caption when Stops edits are unsaved', async () => {
    const user = userEvent.setup();
    prime('2026-01-02');
    render(<Page />);

    await openStopsAndStatsTab(user);
    const stops = await screen.findByRole('button', { name: 'Stops' });
    if (stops.getAttribute('aria-expanded') !== 'true') {
      await user.click(stops);
    }
    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.type(field, 'DCA');

    await visibleCaption('Save or discard your Stops changes first.');
  });
});