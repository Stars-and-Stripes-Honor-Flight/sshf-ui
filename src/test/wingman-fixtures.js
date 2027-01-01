/**
 * Fictional Wingman / interpret-search fixtures for issue #479.
 * Names and IDs are invented. Reuses catalog and interpret defaults from
 * home-search-fixtures.js.
 */

import { catalogFixture, interpretResultFixture, structuredResultsFixture } from '@/test/home-search-fixtures';

export const WINGMAN_DISCLAIMER = "Wingman searches records but can't change them. Check details before acting.";

export const WINGMAN_QUESTION = 'veterans from Sample City on F23 who still need a jacket';

export const WINGMAN_FOLLOW_UP_QUESTION = 'guardians from Sample City on F23';

export function wingmanCatalog(overrides = {}) {
  return catalogFixture({ features: { interpret: true }, ...overrides });
}

export function wingmanInterpretResult(overrides = {}) {
  return interpretResultFixture(overrides);
}

export function wingmanStructuredResults(overrides = {}) {
  return structuredResultsFixture(overrides);
}

export function wingmanVeteranRow(overrides = {}) {
  return {
    id: 'vet-fixture-101',
    type: 'Veteran',
    name: 'Casey Quinn',
    nickname: 'Cas',
    phone: '414-555-0142',
    city: 'Sample City',
    appdate: '2024-05-11',
    flight: 'F23',
    status: 'Active',
    bus: 'Alpha Green',
    pairing: 'Riley Morgan',
    pairingId: 'gdn-fixture-202',
    ...overrides,
  };
}

export function wingmanGuardianRow(overrides = {}) {
  return {
    id: 'gdn-fixture-202',
    type: 'Guardian',
    name: 'Riley Morgan',
    nickname: '',
    phone: '414-555-0188',
    city: 'Sample City',
    appdate: '2024-06-12',
    flight: 'F23',
    status: 'Active',
    bus: 'Bravo Gold',
    pairing: 'Casey Quinn',
    pairingId: 'vet-fixture-101',
    ...overrides,
  };
}

export function wingmanMixedRows() {
  return [wingmanVeteranRow(), wingmanGuardianRow()];
}

export function wingmanManyVeteranRows(count = 7) {
  return Array.from({ length: count }, (_, index) =>
    wingmanVeteranRow({
      id: `vet-fixture-${index + 1}`,
      name: `Pat Example ${index + 1}`,
    })
  );
}

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function interpretHttpError(status, message, extra = {}) {
  const error = new Error(message);
  error.status = status;
  Object.assign(error, extra);
  return error;
}

/**
 * MUI `theme.breakpoints.down('md')` uses a max-width query.
 * `mobile: true` makes those queries match so the sheet layout is used.
 */
export function installMatchMedia({ mobile = false } = {}) {
  window.matchMedia = jest.fn().mockImplementation((query) => {
    const queryText = String(query);
    const isMaxWidth = /max-width/i.test(queryText);
    const isMinWidth = /min-width/i.test(queryText);
    let matches = false;
    if (isMaxWidth) {
      matches = mobile;
    } else if (isMinWidth) {
      matches = !mobile;
    }
    return {
      matches,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    };
  });
}
