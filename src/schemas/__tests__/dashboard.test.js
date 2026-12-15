/** @jest-environment node */

import * as generated from '@/schemas/generated';

const dashboardPayload = {
  generated_at: '2026-12-04T16:00:00.000Z',
  waitlist: {
    veterans: {
      WWII: 0,
      Korea: 5,
      Vietnam: 277,
      'Cold War': 168,
      'Gulf War': 35,
      Afghanistan: 0,
      Iraq: 0,
      Other: 11,
    },
  },
  flights: [
    {
      id: 'flight-a',
      name: 'Test Flight A',
      flight_date: '2026-09-18',
      capacity: 274,
      available_seats: 24,
      veterans: { assigned: 110, confirmed: 110, seated: 110, mail_received: 102, medical_form: 105 },
      guardians: { assigned: 125, confirmed: 123, seated: 125, training_complete: 125, medical_form: 120 },
      crew: { assigned: 15, confirmed: 15, seated: 15, training_complete: 15, medical_form: 15 },
    },
    {
      id: 'flight-b',
      name: 'Test Flight B',
      flight_date: '2026-10-02',
      capacity: 274,
      available_seats: 274,
      veterans: { assigned: 0, confirmed: 0, seated: 0, mail_received: 0, medical_form: 0 },
      guardians: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0, medical_form: 0 },
      crew: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0, medical_form: 0 },
    },
  ],
};

describe('Dashboard OpenAPI schema', () => {
  test('parses the GET /dashboard waitlist and flight summary fixture', () => {
    expect(generated.Dashboard).toBeDefined();
    const parsed = generated.Dashboard.safeParse(dashboardPayload);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.waitlist.veterans.Vietnam).toBe(277);
      expect(parsed.data.flights[0].available_seats).toBe(24);
      expect(parsed.data.flights[1].veterans.assigned).toBe(0);
    }
  });

  test('allows an extra veteran type key and rejects a negative count', () => {
    const extra = {
      ...dashboardPayload,
      waitlist: {
        veterans: { ...dashboardPayload.waitlist.veterans, Modern: 4 },
      },
    };
    expect(generated.Dashboard.safeParse(extra).success).toBe(true);

    const negative = {
      ...dashboardPayload,
      waitlist: {
        veterans: { ...dashboardPayload.waitlist.veterans, Korea: -1 },
      },
    };
    expect(generated.Dashboard.safeParse(negative).success).toBe(false);
  });

  test('accepts a zero-capacity flight and rejects a missing flights array', () => {
    const zeroCapacity = {
      ...dashboardPayload,
      flights: [
        {
          ...dashboardPayload.flights[1],
          id: 'flight-d',
          name: 'Test Flight D',
          capacity: 0,
          available_seats: 0,
        },
      ],
    };
    expect(generated.Dashboard.safeParse(zeroCapacity).success).toBe(true);

    const withoutFlights = { ...dashboardPayload };
    delete withoutFlights.flights;
    expect(generated.Dashboard.safeParse(withoutFlights).success).toBe(false);
  });
});
