/**
 * Fictional Wingman / interpret-search fixtures for issue #479.
 * Names and IDs are invented. Reuses catalog and interpret defaults from
 * home-search-fixtures.js.
 */

import { catalogFixture, interpretResultFixture, structuredResultsFixture } from '@/test/home-search-fixtures';

export const WINGMAN_DISCLAIMER = "Wingman can't edit records, and results may not be exact.";

export const WINGMAN_WELCOME = 'Who are you looking for? Put every detail in one question.';

export const WINGMAN_PLACEHOLDER = 'Describe the veterans or guardians to find';

export const WINGMAN_EMPTY_VISIBLE =
  'No matching records. Try rewording with every detail in one question.';

export const WINGMAN_EMPTY_ANNOUNCER = 'No matching records';

export const WINGMAN_CLEAR_CONVERSATION = 'Clear conversation';

export const WINGMAN_CHIP_SECTION = 'Try another search';

export const WINGMAN_EXAMPLES = [
  'Active Vietnam veterans with no flight assigned who are Marines from Milwaukee County',
  'Army veterans who flew in 2026 and had an activity of artillery',
  "Active veterans assigned to a flight who haven't received their apparel",
  'Active Navy veterans from Waukesha County with no flight assigned',
];

export const WINGMAN_INTRO_TITLE = "Hi, I'm Wingman, your Honor Flight AI assistant.";

export const WINGMAN_INTRO_BODY =
  'I can help find veterans and guardians by details like status, branch, era, county, or flight. Put every detail in one question.';

export const WINGMAN_WELCOME_EXAMPLES = WINGMAN_EXAMPLES.slice(0, 2);

export function wingmanChipsAfterQuestion(question) {
  return WINGMAN_EXAMPLES.filter((example) => example !== question).slice(0, 2);
}

export const WINGMAN_INTRO_DISMISS = 'Got it';

export const WINGMAN_INTRO_STORAGE_KEY = 'sshf-wingman-intro-dismissed';

export const WINGMAN_BANNED_COPY = /\b(?:follow[-‐‑– ]?ups?|also|those|them|as before|refin(?:e|ed|es|ing))\b/i;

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

export function wingmanLaterVeteranRow(overrides = {}) {
  return wingmanVeteranRow({
    id: 'vet-fixture-909',
    name: 'Jordan Hale',
    nickname: 'Jor',
    pairing: '',
    pairingId: '',
    ...overrides,
  });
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

export const WINGMAN_UNSAFE_EXPLANATION =
  'See https://example.com, www.example.com, [Fake Person](https://example.com/fake), <a href="https://example.com/x">click</a>, and javascript:alert(1). Also Pat Invented.';

export const PRIVATE_FIXTURE_TEXT = 'private-fixture-text';

export function conditionLeakValues(interpret = interpretResultFixture()) {
  const values = [];
  for (const condition of interpret.structured?.conditions ?? []) {
    if (condition.value == null) {
      continue;
    }
    if (Array.isArray(condition.value)) {
      values.push(...condition.value.map(String));
    } else {
      values.push(String(condition.value));
    }
  }
  if (interpret.structured?.text) {
    values.push(String(interpret.structured.text));
  }
  return values.filter(Boolean);
}
