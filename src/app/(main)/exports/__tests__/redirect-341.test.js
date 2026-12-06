/**
 * Issue #341 — the old export pages redirect into the reports picker.
 */
import React from 'react';
import { render } from '@testing-library/react';

import '@testing-library/jest-dom';

import CallCenterFollowupPage from '../callcenterfollowup/page';
import FlightRosterPage from '../flight/page';
import TourLeadPage from '../tourlead/page';

const replace = jest.fn();
const push = jest.fn();
const redirect = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  redirect: (...args) => redirect(...args),
  usePathname: () => '/exports/flight',
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn().mockResolvedValue([]),
  formatFlightNameForDisplay: (name) => name,
}));

function navigationTargets() {
  return [...replace.mock.calls, ...push.mock.calls, ...redirect.mock.calls].map((call) => call[0]);
}

describe('export page redirects (#341)', () => {
  beforeEach(() => {
    replace.mockClear();
    push.mockClear();
    redirect.mockClear();
  });

  test('sends /exports/flight to the flight roster report', () => {
    render(<FlightRosterPage />);

    expect(navigationTargets()).toContain('/reports?report=flight-roster');
  });

  test('sends /exports/tourlead to the tour lead report', () => {
    render(<TourLeadPage />);

    expect(navigationTargets()).toContain('/reports?report=tour-lead');
  });

  test('sends /exports/callcenterfollowup to the call center report', () => {
    render(<CallCenterFollowupPage />);

    expect(navigationTargets()).toContain('/reports?report=call-center-follow-up');
  });
});
