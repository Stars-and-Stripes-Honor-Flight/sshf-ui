import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';

export const FLIGHT_LIST_SCOPES = {
  ACTIVE: 'active',
  PAST: 'past',
  ALL: 'all',
};

export const FLIGHT_LIST_DEFAULT_SCOPE = FLIGHT_LIST_SCOPES.ACTIVE;

/** Status filter value aligned with each scope tab (kept in sync in the list view). */
export const FLIGHT_SCOPE_STATUS = {
  [FLIGHT_LIST_SCOPES.ACTIVE]: 'active',
  [FLIGHT_LIST_SCOPES.PAST]: 'completed',
  [FLIGHT_LIST_SCOPES.ALL]: 'all',
};

export const FLIGHT_STATUS_SCOPE = {
  active: FLIGHT_LIST_SCOPES.ACTIVE,
  completed: FLIGHT_LIST_SCOPES.PAST,
  all: FLIGHT_LIST_SCOPES.ALL,
};

export const PAST_FLIGHTS_PREVIEW_LIMIT = 5;

export function isPastFlight(flight) {
  return flight?.completed === true;
}

export function isActiveFlight(flight) {
  return !isPastFlight(flight);
}

export function getFlightYear(flight) {
  if (!flight?.flight_date) {
    return null;
  }
  const year = dayjs(flight.flight_date).year();
  return Number.isFinite(year) ? String(year) : null;
}

export function collectFlightYears(flights) {
  const years = new Set();
  for (const flight of flights) {
    const year = getFlightYear(flight);
    if (year) {
      years.add(year);
    }
  }
  return [...years].sort((a, b) => Number(b) - Number(a));
}

export function countFlightsByScope(flights) {
  const active = flights.filter(isActiveFlight).length;
  const past = flights.filter(isPastFlight).length;
  return { active, past, all: flights.length };
}

function matchesSearch(flight, search) {
  if (!search) {
    return true;
  }
  const query = search.trim().toLowerCase();
  if (!query) {
    return true;
  }
  const rawName = (flight.name || '').toLowerCase();
  const displayName = formatFlightNameForDisplay(flight.name).toLowerCase();
  return rawName.includes(query) || displayName.includes(query);
}

function matchesStatus(flight, statusFilter) {
  if (!statusFilter || statusFilter === 'all') {
    return true;
  }
  if (statusFilter === 'completed') {
    return isPastFlight(flight);
  }
  if (statusFilter === 'active') {
    return isActiveFlight(flight);
  }
  return true;
}

function matchesYear(flight, yearFilter) {
  if (!yearFilter || yearFilter === 'all') {
    return true;
  }
  return getFlightYear(flight) === yearFilter;
}

export function filterFlights(flights, { search = '', status = 'all', year = 'all' } = {}) {
  return flights.filter(
    (flight) => matchesSearch(flight, search) && matchesStatus(flight, status) && matchesYear(flight, year)
  );
}

export function sortActiveFlights(flights) {
  return [...flights].sort((a, b) => new Date(a.flight_date) - new Date(b.flight_date));
}

export function sortPastFlights(flights) {
  return [...flights].sort((a, b) => new Date(b.flight_date) - new Date(a.flight_date));
}

export function partitionFlightsForDisplay(
  flights,
  { scope = FLIGHT_LIST_DEFAULT_SCOPE, previewLimit = PAST_FLIGHTS_PREVIEW_LIMIT } = {}
) {
  const activeFlights = sortActiveFlights(flights.filter(isActiveFlight));
  const pastFlights = sortPastFlights(flights.filter(isPastFlight));
  const pastPreview = pastFlights.slice(0, previewLimit);

  if (scope === FLIGHT_LIST_SCOPES.PAST) {
    return {
      showActiveSection: false,
      activeFlights: [],
      showPastPreview: false,
      pastFlights,
      pastPreview: [],
    };
  }

  if (scope === FLIGHT_LIST_SCOPES.ALL) {
    return {
      showActiveSection: activeFlights.length > 0,
      activeFlights,
      showPastPreview: false,
      pastFlights,
      pastPreview: [],
    };
  }

  return {
    showActiveSection: activeFlights.length > 0,
    activeFlights,
    showPastPreview: false,
    pastFlights: [],
    pastPreview: [],
  };
}