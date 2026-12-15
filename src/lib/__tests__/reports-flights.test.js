/** @jest-environment node */

import { defaultUpcomingFlightId } from '../reports-flights';

describe('defaultUpcomingFlightId', () => {
  test('includes a flight scheduled on the local calendar day', () => {
    // Local civil time. 2026-12-04T18:00:00-06:00 is already Dec 5 in UTC, and
    // Jest replaces process.env, so assigning TZ does not change Date.
    const now = new Date(2026, 11, 4, 18, 0, 0, 0);
    const flights = [
      { _id: 'tomorrow', flight_date: '2026-12-05' },
      { _id: 'today', flight_date: '2026-12-04' },
    ];

    expect(defaultUpcomingFlightId(flights, now)).toBe('today');
  });
});
