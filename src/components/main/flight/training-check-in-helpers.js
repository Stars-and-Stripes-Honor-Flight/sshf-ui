/**
 * Helpers for Training Check-In Mode (#350): queue building, stats, filters, and roster patches.
 */

import { formatPhoneNumber } from '@/lib/format-phone-number';

export const TRAINING_QUICK_FILTERS = {
  NOT_TRAINED: 'not_trained',
  MISSING_WAIVER: 'missing_waiver',
  SEE_DOC: 'see_doc',
  CHECKED_IN_TODAY: 'checked_in_today',
};

/** Allowed `flight.training` values on sshf-api Guardian model. */
export const VALID_TRAINING_TYPES = ['Main', 'Web', 'Make-up', 'Previous', 'Phone', 'None'];

export const SESSION_FILTER_ALL = 'all';

/** @typedef {'not_trained' | 'missing_waiver' | 'see_doc' | 'checked_in_today'} TrainingQuickFilter */

/**
 * @param {Array} pairs
 * @returns {Array<{ pair: object, guardian: object, veteran: object | undefined }>}
 */
export function listTrainingGuardianRows(pairs) {
  const rows = [];
  for (const pair of pairs || []) {
    const guardian = pair.people?.find((person) => person.type === 'Guardian');
    if (!guardian) {
      continue;
    }
    const veteran = pair.people?.find((person) => person.type === 'Veteran');
    rows.push({ pair, guardian, veteran });
  }
  return rows;
}

export function guardianDisplayName(guardian) {
  return `${guardian?.name_first ?? ''} ${guardian?.name_last ?? ''}`.trim();
}

export function veteranDisplayName(veteran) {
  if (!veteran) {
    return '';
  }
  return `${veteran.name_first ?? ''} ${veteran.name_last ?? ''}`.trim();
}

/** Strips CouchDB medical suffix brackets (e.g. `[]`, `[A]`) from roster training labels. */
export function normalizeTrainingType(value) {
  return String(value ?? '')
    .replace(/\s*\[[^\]]*\]\s*$/g, '')
    .trim();
}

export function normalizeGuardianTrainingValue(training) {
  const trimmed = normalizeTrainingType(training);
  if (!trimmed) {
    return 'None';
  }
  return trimmed;
}

export function isValidTrainingType(value) {
  return VALID_TRAINING_TYPES.includes(normalizeTrainingType(value));
}

/**
 * @param {object | undefined} guardian
 * @param {string} sessionFilter
 */
export function resolveDrawerTrainingType(guardian, sessionFilter = SESSION_FILTER_ALL) {
  const current = normalizeTrainingType(guardian?.training);
  if (current !== '' && isValidTrainingType(current)) {
    return current;
  }
  if (
    sessionFilter &&
    sessionFilter !== SESSION_FILTER_ALL &&
    sessionFilter !== 'None' &&
    isValidTrainingType(sessionFilter)
  ) {
    return sessionFilter;
  }
  return 'Main';
}

/**
 * Session filter dropdown: All sessions, API types on roster, plus legacy values (e.g. Alt).
 * @param {Array} pairs
 */
export function buildSessionFilterOptions() {
  return [SESSION_FILTER_ALL, ...VALID_TRAINING_TYPES];
}

/**
 * @param {object} guardian
 * @param {string} sessionFilter
 */
export function guardianMatchesSessionFilter(guardian, sessionFilter) {
  if (!sessionFilter || sessionFilter === SESSION_FILTER_ALL) {
    return true;
  }
  const guardianType = normalizeGuardianTrainingValue(guardian.training);
  const filterType = normalizeGuardianTrainingValue(sessionFilter);
  return guardianType === filterType;
}

function normalizeSearch(value) {
  return (value ?? '').trim().toLowerCase();
}

function phoneDigits(value) {
  return (value ?? '').replace(/\D/g, '');
}

/**
 * @param {{ guardian: object, veteran?: object }} row
 * @param {string} query
 */
export function rowMatchesTrainingSearch(row, query) {
  const q = normalizeSearch(query);
  if (!q) {
    return true;
  }
  const guardianName = normalizeSearch(guardianDisplayName(row.guardian));
  const veteranName = normalizeSearch(veteranDisplayName(row.veteran));
  const phone = phoneDigits(row.guardian.phone_mbl);
  const qDigits = phoneDigits(q);
  if (guardianName.includes(q) || veteranName.includes(q)) {
    return true;
  }
  if (qDigits.length >= 3 && phone.includes(qDigits)) {
    return true;
  }
  return false;
}

/**
 * @param {object} guardian
 * @param {Set<string>} checkedInTodayIds
 */
export function isGuardianCheckedInToday(guardian, checkedInTodayIds) {
  return checkedInTodayIds?.has(guardian.id);
}

/**
 * @param {object} guardian
 * @param {TrainingQuickFilter | null} filter
 * @param {Set<string>} checkedInTodayIds
 */
export function guardianMatchesQuickFilter(guardian, filter, checkedInTodayIds) {
  if (!filter) {
    return true;
  }
  switch (filter) {
    case TRAINING_QUICK_FILTERS.NOT_TRAINED:
      return guardian.training_complete !== true;
    case TRAINING_QUICK_FILTERS.MISSING_WAIVER:
      return guardian.flight_waiver !== true;
    case TRAINING_QUICK_FILTERS.SEE_DOC:
      return guardian.flight_training_see_doc === true;
    case TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY:
      return isGuardianCheckedInToday(guardian, checkedInTodayIds);
    default:
      return true;
  }
}

/**
 * @param {Array} pairs
 * @param {{ search?: string, quickFilter?: TrainingQuickFilter | null, checkedInTodayIds?: Set<string>, sessionFilter?: string }} options
 */
export function filterTrainingQueueRows(pairs, options = {}) {
  const {
    search = '',
    quickFilter = TRAINING_QUICK_FILTERS.NOT_TRAINED,
    checkedInTodayIds = new Set(),
    sessionFilter = SESSION_FILTER_ALL,
  } = options;
  return listTrainingGuardianRows(pairs)
    .filter((row) => guardianMatchesSessionFilter(row.guardian, sessionFilter))
    .filter((row) => rowMatchesTrainingSearch(row, search))
    .filter((row) => guardianMatchesQuickFilter(row.guardian, quickFilter, checkedInTodayIds));
}

/**
 * @param {Array} pairs
 * @param {Set<string>} checkedInTodayIds
 * @param {string} sessionFilter
 */
export function computeTrainingProgressStats(pairs, checkedInTodayIds = new Set(), sessionFilter = SESSION_FILTER_ALL) {
  const rows = listTrainingGuardianRows(pairs).filter((row) =>
    guardianMatchesSessionFilter(row.guardian, sessionFilter)
  );
  const total = rows.length;
  let trained = 0;
  let waivers = 0;
  let seeDoc = 0;

  const counts = {
    [TRAINING_QUICK_FILTERS.NOT_TRAINED]: 0,
    [TRAINING_QUICK_FILTERS.MISSING_WAIVER]: 0,
    [TRAINING_QUICK_FILTERS.SEE_DOC]: 0,
    [TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]: 0,
  };

  for (const { guardian } of rows) {
    if (guardian.training_complete === true) {
      trained += 1;
    } else {
      counts[TRAINING_QUICK_FILTERS.NOT_TRAINED] += 1;
    }
    if (guardian.flight_waiver === true) {
      waivers += 1;
    } else {
      counts[TRAINING_QUICK_FILTERS.MISSING_WAIVER] += 1;
    }
    if (guardian.flight_training_see_doc === true) {
      seeDoc += 1;
      counts[TRAINING_QUICK_FILTERS.SEE_DOC] += 1;
    }
    if (isGuardianCheckedInToday(guardian, checkedInTodayIds)) {
      counts[TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY] += 1;
    }
  }

  const percent = total > 0 ? Math.round((trained / total) * 100) : 0;

  return { total, trained, waivers, seeDoc, percent, chipCounts: counts };
}

/**
 * Maps drawer form values to the partial update shape consumed by buildPersonUpdatePayload.
 * @param {object} values
 */
export function buildTrainingCheckInUpdatePayload(values) {
  const trainingType = normalizeTrainingType(values.trainingType);
  const payload = {
    name: { middle: values.middleName ?? '' },
    address: { phone_mbl: formatPhoneNumber(values.mobile ?? '') },
    flight: {
      training_complete: Boolean(values.trained),
      training_notes: values.trainingNotes ?? '',
      training_see_doc: Boolean(values.seeDoc),
      paid: Boolean(values.paid),
      waiver: Boolean(values.waiver),
    },
  };
  if (isValidTrainingType(trainingType)) {
    payload.flight.training = trainingType;
  }
  return payload;
}

/**
 * Flat flight-detail person fields to merge after a successful check-in.
 * @param {object} values - same shape as buildTrainingCheckInUpdatePayload input
 */
export function trainingCheckInDetailPersonPatch(values) {
  const trainingType = normalizeTrainingType(values.trainingType);
  return {
    name_middle: values.middleName ?? '',
    phone_mbl: formatPhoneNumber(values.mobile ?? ''),
    training_complete: Boolean(values.trained),
    flight_training_notes: values.trainingNotes ?? '',
    flight_training_see_doc: Boolean(values.seeDoc),
    flight_paid: Boolean(values.paid),
    flight_waiver: Boolean(values.waiver),
    ...(isValidTrainingType(trainingType) ? { training: trainingType } : {}),
  };
}

/**
 * @param {Array} pairs
 * @param {string} guardianId
 * @param {object} patch
 */
export function patchGuardianInFlightPairs(pairs, guardianId, patch) {
  return (pairs || []).map((pair) => ({
    ...pair,
    people: (pair.people || []).map((person) =>
      person.type === 'Guardian' && person.id === guardianId ? { ...person, ...patch } : person
    ),
  }));
}

export function sessionCheckedInStorageKey(flightId) {
  const today = new Date().toISOString().slice(0, 10);
  return `sshf-training-checkin-today:${flightId}:${today}`;
}

export function loadCheckedInTodayIds(flightId) {
  if (typeof sessionStorage === 'undefined' || !flightId) {
    return new Set();
  }
  try {
    const raw = sessionStorage.getItem(sessionCheckedInStorageKey(flightId));
    if (!raw) {
      return new Set();
    }
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function saveCheckedInTodayIds(flightId, ids) {
  if (typeof sessionStorage === 'undefined' || !flightId) {
    return;
  }
  try {
    sessionStorage.setItem(sessionCheckedInStorageKey(flightId), JSON.stringify([...ids]));
  } catch {
    // ignore quota errors in tests
  }
}

/**
 * @param {object} guardian
 * @param {string} sessionFilter
 */
export function initialDrawerFormState(guardian, sessionFilter = SESSION_FILTER_ALL) {
  return {
    middleName: guardian?.name_middle ?? '',
    mobile: guardian?.phone_mbl ?? '',
    trained: guardian?.training_complete === true,
    waiver: guardian?.flight_waiver === true,
    paid: guardian?.flight_paid === true,
    seeDoc: guardian?.flight_training_see_doc === true,
    trainingType: resolveDrawerTrainingType(guardian, sessionFilter),
    trainingNotes: guardian?.flight_training_notes ?? '',
  };
}