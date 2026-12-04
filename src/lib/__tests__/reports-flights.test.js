import { defaultUpcomingFlightId } from '../reports-flights';

describe('defaultUpcomingFlightId', () => {
  test('includes a flight scheduled today in Central time', () => {
    const previousTimezone = process.env.TZ;
    process.env.TZ = 'America/Chicago';

    try {
      const flights = [
        { _id: 'tomorrow', flight_date: '2026-12-05' },
        { _id: 'today', flight_date: '2026-12-04' },
      ];

      expect(
        defaultUpcomingFlightId(flights, new Date('2026-12-04T18:00:00-06:00'))
      ).toBe('today');
    } finally {
      if (previousTimezone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTimezone;
      }
    }
  });
});
