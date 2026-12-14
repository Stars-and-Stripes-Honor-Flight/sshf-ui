/**
 * Persist flight roster filter/sort controls per flight in localStorage.
 */

export const ROSTER_CONTROLS_SCHEMA_VERSION = 1;

export const CREW_POSITION_OPTIONS = [
  'Bus Captain',
  'Tour Lead',
  'Medical Team',
  'PR',
  'Fly Ahead',
  'Photographer',
];

const CREW_FILTER_VALUES = new Set(['all', 'any', ...CREW_POSITION_OPTIONS]);

export const DEFAULT_ROSTER_CONTROLS = {
  nameFilter: '',
  statusFilter: 'all',
  busFilter: 'all',
  planeFilter: 'all',
  assignedCallerFilter: 'all',
  crewFilter: 'all',
  sortBy: 'name',
  noGuardianOnly: false,
  trainingTypeFilter: [],
  trainingGuardiansFocus: true,
  missingMailOnly: false,
  mailCallVeteransFocus: true,
  issueTypeFilter: 'all',
};

const STATUS_FILTER_VALUES = new Set(['all', 'ok', 'issues', 'nofly']);
const PLANE_FILTER_VALUES = new Set(['all', 'Alpha', 'Bravo', 'None']);
const SORT_BY_VALUES = new Set([
  'name',
  'guardianName',
  'bus',
  'assignment',
  'group',
  'medExprnc',
  'status',
  'seat',
]);

/**
 * @param {string} flightId
 * @returns {string}
 */
export function getFlightRosterControlsStorageKey(flightId) {
  return `sshf.flightRosterControls.v1.${flightId}`;
}

/**
 * @param {unknown} value
 * @param {Set<string>} allowed
 * @param {string} fallback
 * @returns {string}
 */
function normalizeEnum(value, allowed, fallback) {
  return typeof value === 'string' && allowed.has(value) ? value : fallback;
}

/**
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
function normalizeString(value, fallback) {
  return typeof value === 'string' ? value : fallback;
}

/**
 * @param {unknown} value
 * @param {boolean} fallback
 * @returns {boolean}
 */
function normalizeBoolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function normalizeStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item) => typeof item === 'string' && item.trim() !== '');
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function normalizeCrewFilter(value) {
  return typeof value === 'string' && CREW_FILTER_VALUES.has(value) ? value : 'all';
}

/**
 * Load saved roster controls for a flight.
 * @param {string | null | undefined} flightId
 * @returns {typeof DEFAULT_ROSTER_CONTROLS}
 */
export function loadFlightRosterControls(flightId) {
  if (typeof window === 'undefined' || !flightId) {
    return { ...DEFAULT_ROSTER_CONTROLS };
  }

  try {
    const raw = localStorage.getItem(getFlightRosterControlsStorageKey(flightId));
    if (!raw) {
      return { ...DEFAULT_ROSTER_CONTROLS };
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_ROSTER_CONTROLS };
    }

    return {
      nameFilter: normalizeString(parsed.nameFilter, DEFAULT_ROSTER_CONTROLS.nameFilter),
      statusFilter: normalizeEnum(
        parsed.statusFilter,
        STATUS_FILTER_VALUES,
        DEFAULT_ROSTER_CONTROLS.statusFilter
      ),
      busFilter: normalizeString(parsed.busFilter, DEFAULT_ROSTER_CONTROLS.busFilter),
      planeFilter: normalizeEnum(
        parsed.planeFilter,
        PLANE_FILTER_VALUES,
        DEFAULT_ROSTER_CONTROLS.planeFilter
      ),
      assignedCallerFilter: normalizeString(
        parsed.assignedCallerFilter,
        DEFAULT_ROSTER_CONTROLS.assignedCallerFilter
      ),
      crewFilter: normalizeCrewFilter(parsed.crewFilter),
      sortBy: normalizeEnum(parsed.sortBy, SORT_BY_VALUES, DEFAULT_ROSTER_CONTROLS.sortBy),
      noGuardianOnly: normalizeBoolean(parsed.noGuardianOnly, DEFAULT_ROSTER_CONTROLS.noGuardianOnly),
      trainingTypeFilter: normalizeStringArray(parsed.trainingTypeFilter),
      trainingGuardiansFocus: normalizeBoolean(
        parsed.trainingGuardiansFocus,
        DEFAULT_ROSTER_CONTROLS.trainingGuardiansFocus
      ),
      missingMailOnly: normalizeBoolean(parsed.missingMailOnly, DEFAULT_ROSTER_CONTROLS.missingMailOnly),
      mailCallVeteransFocus: normalizeBoolean(
        parsed.mailCallVeteransFocus,
        DEFAULT_ROSTER_CONTROLS.mailCallVeteransFocus
      ),
      issueTypeFilter: normalizeString(parsed.issueTypeFilter, DEFAULT_ROSTER_CONTROLS.issueTypeFilter),
    };
  } catch (error) {
    console.warn('Failed to load flight roster controls:', error);
    return { ...DEFAULT_ROSTER_CONTROLS };
  }
}

/**
 * Save roster controls for a flight.
 * @param {string | null | undefined} flightId
 * @param {Partial<typeof DEFAULT_ROSTER_CONTROLS>} controls
 */
export function saveFlightRosterControls(flightId, controls) {
  if (typeof window === 'undefined' || !flightId) {
    return;
  }

  const payload = {
    version: ROSTER_CONTROLS_SCHEMA_VERSION,
    nameFilter: normalizeString(controls.nameFilter, DEFAULT_ROSTER_CONTROLS.nameFilter),
    statusFilter: normalizeEnum(
      controls.statusFilter,
      STATUS_FILTER_VALUES,
      DEFAULT_ROSTER_CONTROLS.statusFilter
    ),
    busFilter: normalizeString(controls.busFilter, DEFAULT_ROSTER_CONTROLS.busFilter),
    planeFilter: normalizeEnum(
      controls.planeFilter,
      PLANE_FILTER_VALUES,
      DEFAULT_ROSTER_CONTROLS.planeFilter
    ),
    assignedCallerFilter: normalizeString(
      controls.assignedCallerFilter,
      DEFAULT_ROSTER_CONTROLS.assignedCallerFilter
    ),
    crewFilter: normalizeCrewFilter(controls.crewFilter),
    sortBy: normalizeEnum(controls.sortBy, SORT_BY_VALUES, DEFAULT_ROSTER_CONTROLS.sortBy),
    noGuardianOnly: normalizeBoolean(controls.noGuardianOnly, DEFAULT_ROSTER_CONTROLS.noGuardianOnly),
    trainingTypeFilter: normalizeStringArray(controls.trainingTypeFilter),
    trainingGuardiansFocus: normalizeBoolean(
      controls.trainingGuardiansFocus,
      DEFAULT_ROSTER_CONTROLS.trainingGuardiansFocus
    ),
    missingMailOnly: normalizeBoolean(controls.missingMailOnly, DEFAULT_ROSTER_CONTROLS.missingMailOnly),
    mailCallVeteransFocus: normalizeBoolean(
      controls.mailCallVeteransFocus,
      DEFAULT_ROSTER_CONTROLS.mailCallVeteransFocus
    ),
    issueTypeFilter: normalizeString(controls.issueTypeFilter, DEFAULT_ROSTER_CONTROLS.issueTypeFilter),
  };

  try {
    localStorage.setItem(getFlightRosterControlsStorageKey(flightId), JSON.stringify(payload));
  } catch (error) {
    console.warn('Failed to save flight roster controls:', error);
  }
}

/**
 * Reset persisted roster controls for a flight to defaults.
 * @param {string | null | undefined} flightId
 * @returns {typeof DEFAULT_ROSTER_CONTROLS}
 */
export function resetFlightRosterControls(flightId) {
  const defaults = { ...DEFAULT_ROSTER_CONTROLS };
  saveFlightRosterControls(flightId, defaults);
  return defaults;
}
