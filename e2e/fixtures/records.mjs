export const VETERAN_ID = 'veteran-riley-quinn';
export const GUARDIAN_ID = 'guardian-jane-smith';
export const FLIGHT_ID = 'flight-e2e-214';
export const PAIR_SEARCH_VETERAN_ID = 'vet-e2e-taylor';

/** Minimal fictional veteran document (no real people). */
export function createVeteranFixture(overrides = {}) {
  return {
    _id: VETERAN_ID,
    _rev: '1-fictional',
    type: 'Veteran',
    name: { first: 'Riley', middle: 'Q', last: 'Quinn', nickname: '' },
    address: {
      street: '100 Example Lane',
      city: 'Sampletown',
      state: 'WI',
      zip: '53703',
      county: 'Example County',
      phone_day: '608-555-0100',
      phone_mbl: '',
      phone_eve: '',
      email: 'riley.quinn@example.com',
    },
    service: { branch: 'Army', rank: 'E5', dates: '1968-1970', activity: 'Fictional unit' },
    vet_type: 'Vietnam',
    birth_date: '1948-04-02',
    gender: 'F',
    app_date: '2024-01-01',
    weight: '',
    medical: {
      level: '1',
      alt_level: '',
      food_restriction: 'None',
      limitations: '',
      review: '',
      usesCane: false,
      usesWalker: false,
      usesWheelchair: false,
      usesScooter: false,
      isWheelchairBound: false,
      requiresOxygen: false,
      examRequired: false,
      release: false,
      form: false,
    },
    flight: {
      status: 'Active',
      id: '',
      group: '',
      bus: '',
      seat: '',
      waiver: false,
      status_note: '',
      confirmed_date: '',
      confirmed_by: '',
      mediaWaiver: false,
      vaccinated: false,
      infection_test: false,
      nofly: false,
      history: [],
    },
    emerg_contact: {
      name: 'Avery Quinn',
      relation: 'Sibling',
      address: {
        street: '200 Example Lane',
        city: 'Sampletown',
        state: 'WI',
        zip: '53703',
        phone: '608-555-0199',
        phone_mbl: '',
        email: 'avery.quinn@example.com',
      },
    },
    guardian: { name: '', id: '', pref_notes: '', history: [] },
    call: {
      assigned_to: '',
      notes: '',
      fm_number: '',
      email_sent: false,
      history: [],
    },
    mail_call: {
      received: false,
      adopt: false,
      notes: '',
    },
    apparel: {
      item: 'None',
      jacket_size: '',
      shirt_size: '',
      delivery: '',
      date: '',
      by: '',
      notes: '',
    },
    metadata: {
      created_at: '2024-01-01T10:00:00.000Z',
      created_by: 'e2e@example.com',
      updated_at: '2024-01-01T10:00:00.000Z',
      updated_by: 'e2e@example.com',
    },
    ...overrides,
  };
}

export function createGuardianFixture(overrides = {}) {
  return {
    _id: GUARDIAN_ID,
    _rev: '1-fictional',
    type: 'Guardian',
    name: { first: 'Jane', middle: 'B', last: 'Smith', nickname: 'Janey' },
    address: {
      street: '456 Oak Ave',
      city: 'Springfield',
      state: 'IL',
      zip: '62701',
      county: 'Sangamon',
      phone_day: '555-123-4567',
      phone_eve: '555-987-6543',
      phone_mbl: '555-456-7890',
      email: 'jane.smith@example.com',
    },
    birth_date: '1985-03-15',
    gender: 'F',
    weight: '140',
    occupation: 'Teacher',
    app_date: '2024-01-01',
    notes: { service: 'N', other: 'No military service' },
    medical: {
      level: 'A',
      food_restriction: 'None',
      can_push: true,
      can_lift: true,
      limitations: 'None',
      experience: 'First aid certified',
      release: true,
      form: true,
    },
    flight: {
      status: 'Active',
      id: 'FL123',
      group: 'Group A',
      bus: 'Alpha1',
      seat: '12A',
      waiver: true,
      vaccinated: true,
      training: 'Main',
      training_complete: true,
      training_see_doc: false,
      training_notes: 'Completed main training',
      status_note: 'Ready for flight',
      mediaWaiver: true,
      infection_test: true,
      nofly: false,
      booksOrdered: 2,
      confirmed_date: '2024-02-01',
      confirmed_by: 'John Admin',
      paid: true,
      exempt: false,
      history: [],
    },
    call: {
      assigned_to: 'Call Center Rep',
      notes: 'Initial contact made',
      fm_number: '12345',
      email_sent: true,
      history: [],
    },
    emerg_contact: {
      name: 'Bob Smith',
      relation: 'Spouse',
      address: {
        phone: '555-999-8888',
        email: 'bob.smith@example.com',
      },
    },
    veteran: {
      pref_notes: 'Prefers to work with WWII veterans',
      pairings: [
        {
          id: 'vet-456',
          name: 'John Veteran',
        },
      ],
      history: [],
    },
    shirt: { size: 'M' },
    apparel: {
      item: 'Both',
      jacket_size: 'M',
      shirt_size: 'M',
      delivery: 'Training',
      date: '2024-01-25',
      by: 'Admin User',
      notes: 'Apparel sent to training',
    },
    crew: { crew_position: '', comms_username: '' },
    metadata: {
      created_at: '2024-01-01T10:00:00.000Z',
      created_by: 'e2e@example.com',
      updated_at: '2024-01-15T14:30:00.000Z',
      updated_by: 'e2e@example.com',
    },
    ...overrides,
  };
}

export function createFlightDetailsFixture() {
  const paired = {
    pairId: 'paired',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      {
        type: 'Veteran',
        id: 'vet-paired',
        name_first: 'Pat',
        name_last: 'Paired',
        bus: 'Alpha1',
        seat: '1A',
        confirmed: true,
        medical_form: true,
        medical_level: 'Level 1',
        nofly: false,
        mail_call_received: true,
      },
      {
        type: 'Guardian',
        id: 'grd-paired',
        name_first: 'Gail',
        name_last: 'Guardian',
        bus: 'Alpha1',
        seat: '1B',
        confirmed: true,
        medical_form: true,
        training_complete: true,
        training: 'Complete',
        nofly: false,
      },
    ],
  };

  const unpaired = {
    pairId: 'unpaired',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      {
        type: 'Veteran',
        id: 'vet-unpaired',
        name_first: 'Uma',
        name_last: 'Unpaired',
        bus: 'Alpha1',
        seat: '2A',
        confirmed: true,
        medical_form: true,
        medical_level: 'Level 1',
        nofly: false,
      },
    ],
  };

  return {
    flight: {
      name: 'May 2026',
      completed: false,
      flight_date: '2026-05-01',
      capacity: 40,
    },
    stats: {
      flight: { Alpha: 3, Bravo: 0, None: 0 },
      tours: { Alpha: 3, Bravo: 0, None: 0 },
      buses: { Alpha1: 3 },
    },
    pairs: [paired, unpaired],
  };
}

export function pairingSearchVeteranRow() {
  return {
    id: PAIR_SEARCH_VETERAN_ID,
    name: 'Taylor Example',
    flight: 'Nov-2026',
    city: 'Sample City',
    status: 'Active',
  };
}

export function dashboardFixture() {
  return {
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
        veterans: { assigned: 110, confirmed: 110, seated: 110, mail_received: 102 },
        guardians: { assigned: 125, confirmed: 123, seated: 125, training_complete: 125 },
        crew: { assigned: 15, confirmed: 15, seated: 15, training_complete: 15 },
      },
      {
        id: 'flight-b',
        name: 'Test Flight B',
        flight_date: '2026-10-02',
        capacity: 274,
        available_seats: 274,
        veterans: { assigned: 0, confirmed: 0, seated: 0, mail_received: 0 },
        guardians: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0 },
        crew: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0 },
      },
    ],
  };
}