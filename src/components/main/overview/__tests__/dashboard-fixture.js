export const DASHBOARD_GENERATED_AT = '2026-12-04T16:00:00.000Z';

export const waitlistVeterans = {
  WWII: 0,
  Korea: 5,
  Vietnam: 277,
  'Cold War': 168,
  'Gulf War': 35,
  Afghanistan: 0,
  Iraq: 0,
  Other: 11,
};

function partyStats(overrides = {}) {
  return {
    assigned: 0,
    confirmed: 0,
    seated: 0,
    training_complete: 0,
    medical_form: 0,
    ...overrides,
  };
}

export function flightSummary(overrides = {}) {
  return {
    id: 'flight-a',
    name: 'Test Flight A',
    flight_date: '2026-09-18',
    capacity: 274,
    available_seats: 24,
    veterans: {
      assigned: 110,
      confirmed: 110,
      seated: 110,
      mail_received: 102,
      medical_form: 105,
    },
    guardians: partyStats({
      assigned: 125,
      confirmed: 123,
      seated: 125,
      training_complete: 125,
      medical_form: 120,
    }),
    crew: partyStats({
      assigned: 15,
      confirmed: 15,
      seated: 15,
      training_complete: 15,
      medical_form: 15,
    }),
    ...overrides,
  };
}

export function emptyFlightSummary(overrides = {}) {
  return flightSummary({
    id: 'flight-b',
    name: 'Test Flight B',
    flight_date: '2026-10-02',
    capacity: 274,
    available_seats: 274,
    veterans: {
      assigned: 0,
      confirmed: 0,
      seated: 0,
      mail_received: 0,
      medical_form: 0,
    },
    guardians: partyStats(),
    crew: partyStats(),
    ...overrides,
  });
}

export function dashboardFixture({ veterans = waitlistVeterans, flights } = {}) {
  return {
    generated_at: DASHBOARD_GENERATED_AT,
    waitlist: {
      veterans: { ...veterans },
    },
    flights: flights || [flightSummary(), emptyFlightSummary()],
  };
}
