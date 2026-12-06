/**
 * Fictional roster used by the Flight Details TDD suites (#330, #340).
 * Bus codes follow AGENTS.md: Alpha4 displays as Alpha Green, Alpha1 as Alpha Red.
 */

export function veteran(overrides) {
  return {
    type: 'Veteran',
    bus: 'Alpha4',
    seat: '1A',
    confirmed: true,
    medical_form: true,
    medical_level: 'Level 1',
    nofly: false,
    mail_call_received: true,
    city: 'Exampleville',
    phone_mbl: '555-0100',
    ...overrides,
  };
}

export function guardian(overrides) {
  return {
    type: 'Guardian',
    bus: 'Alpha4',
    seat: '1B',
    confirmed: true,
    medical_form: true,
    training_complete: true,
    training: 'Complete',
    nofly: false,
    city: 'Exampleville',
    phone_mbl: '555-0101',
    crew: { crew_position: 'Medical Team' },
    ...overrides,
  };
}

/** Ready pair on Alpha4 (Alpha Green). */
export const readyPair = {
  pairId: 'ready',
  busMismatch: false,
  missingPairedPerson: false,
  people: [
    veteran({
      id: 'vet-ada',
      name_first: 'Ada',
      name_last: 'Example',
      assigned_to: 'Pat Caller',
    }),
    guardian({ id: 'grd-gus', name_first: 'Gus', name_last: 'Example' }),
  ],
};

/** Unpaired veteran on Alpha4, so Issues + Alpha Green still includes her. */
export const unpairedPair = {
  pairId: 'unpaired',
  busMismatch: false,
  missingPairedPerson: false,
  people: [
    veteran({
      id: 'vet-uma',
      name_first: 'Uma',
      name_last: 'Unpaired',
      mail_call_received: false,
    }),
  ],
};

/**
 * Unpaired veteran who is also flagged as a bus mismatch.
 * Top readiness label is Needs guardian, with "+1" for the second problem.
 * Bus is Alpha1 so an Alpha Green filter still hides this row.
 */
export const twoProblemPair = {
  pairId: 'two-problems',
  busMismatch: true,
  missingPairedPerson: false,
  people: [
    veteran({
      id: 'vet-ida',
      name_first: 'Ida',
      name_last: 'Issue',
      bus: 'Alpha1',
      mail_call_received: false,
    }),
  ],
};

/** Bus mismatch on other buses, so a Green-bus filter hides this pair. */
export const mismatchPair = {
  pairId: 'mismatch',
  busMismatch: true,
  missingPairedPerson: false,
  people: [
    veteran({
      id: 'vet-ned',
      name_first: 'Ned',
      name_last: 'District',
      bus: 'Alpha1',
      mail_call_received: true,
    }),
    guardian({
      id: 'grd-dana',
      name_first: 'Dana',
      name_last: 'District',
      bus: 'Alpha2',
      crew: { crew_position: 'Photographer' },
    }),
  ],
};

export const rosterPairs = [readyPair, unpairedPair, mismatchPair, twoProblemPair];

export const flightDetailsPayload = {
  flight: {
    name: 'Fall 2026 Flight',
    completed: false,
    flight_date: '2026-10-17',
    capacity: 40,
  },
  stats: {
    flight: { Alpha: 3, Bravo: 0, None: 0 },
    tours: { Alpha: 3, Bravo: 0, None: 0 },
    buses: { Alpha4: 2, Alpha1: 1, Alpha2: 1 },
  },
  pairs: rosterPairs,
};

export const assignmentPayload = {
  counts: {
    veterans: 3,
    guardians: 2,
    veteransConfirmed: 3,
    guardiansConfirmed: 2,
    remaining: 10,
  },
};

/**
 * jsdom stand-in for MUI useMediaQuery. `width` is the CSS viewport width.
 */
export function mockViewport(width) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
  window.matchMedia = jest.fn().mockImplementation((query) => {
    const max = /max-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
    const min = /min-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
    let matches = false;
    if (max) {
      matches = width <= Number(max[1]);
    } else if (min) {
      matches = width >= Number(min[1]);
    }
    return {
      matches,
      media: query,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    };
  });
}

/** Document order: `earlier` comes before `later`. */
export function expectBefore(earlier, later) {
  expect(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}
