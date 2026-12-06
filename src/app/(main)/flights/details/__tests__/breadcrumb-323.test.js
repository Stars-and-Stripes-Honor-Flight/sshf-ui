/**
 * Issue #323 — a flight detail page shows Flights / {display name}.
 * Fixture flight name is fictional (Dec2026), matching the issue example.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import FlightDetailsPage from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: () => 'flight-dec2026' }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/flights/details',
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: { permissions: [], hasAccess: true },
  }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlightDetails: jest.fn().mockResolvedValue({
      flight: {
        _id: 'flight-dec2026',
        name: 'Dec2026',
        flight_date: '2026-12-04',
        type: 'Flight',
      },
      pairs: [],
    }),
    getFlightAssignments: jest.fn().mockResolvedValue({
      pairs: [],
      counts: {
        veterans: 0,
        guardians: 0,
        veteransConfirmed: 0,
        guardiansConfirmed: 0,
        remaining: 0,
      },
    }),
    getFlight: jest.fn().mockResolvedValue({
      _id: 'flight-dec2026',
      _rev: '1-fictional',
      name: 'Dec2026',
      flight_date: '2026-12-04',
      type: 'Flight',
      capacity: 1,
    }),
    getPublicApiVersion: jest.fn().mockResolvedValue('9.9.9'),
  },
}));

describe('flight detail breadcrumb (#323)', () => {
  test('renders safely while the flight record is still loading', () => {
    api.getFlight.mockReturnValueOnce(new Promise(() => {}));

    render(<FlightDetailsPage />);

    const crumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(crumb).toHaveTextContent('Flights');
    expect(crumb).toHaveTextContent('Flight');
  });

  test('shows Flights / Dec2026 with a link back to the flights search', async () => {
    render(<FlightDetailsPage />);

    const crumb = await screen.findByRole('navigation', { name: 'Breadcrumb' });
    expect(crumb).toHaveTextContent('Flights');
    expect(crumb).toHaveTextContent('Dec2026');
    expect(screen.getByRole('link', { name: 'Flights' })).toHaveAttribute('href', '/search-flights');
  });
});