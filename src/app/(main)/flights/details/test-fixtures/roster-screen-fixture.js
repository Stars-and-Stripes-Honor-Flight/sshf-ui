/**
 * Fictional roster used by the Flight Details TDD suites (#330).
 */

import { cleanup } from '@testing-library/react';

import { resetFlightDetailsNavigationMock } from '@/test/flight-details-navigation-mock';

/** Clear DOM, browser storage, and mock call history between roster screen tests. */
export function resetRosterTestIsolation(flightId = 'flight-362') {
  resetFlightDetailsNavigationMock(flightId);
  cleanup();
  document.querySelectorAll('.MuiModal-root, .MuiDrawer-root').forEach((node) => {
    node.remove();
  });
  try {
    localStorage.clear();
  } catch {
    // jsdom may not expose storage in some setups
  }
  try {
    sessionStorage.clear();
  } catch {
    // same
  }
  jest.clearAllMocks();
}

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
    guardian({ id: 'grd-gus', name_first: 'Gus', name_last: 'Example', crew: { crew_position: '' } }),
  ],
};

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

/** Document order: `earlier` comes before `later`. */
export function expectBefore(earlier, later) {
  expect(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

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
    if (/prefers-reduced-motion:\s*reduce/.test(query)) {
      matches = true;
    } else if (max) {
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