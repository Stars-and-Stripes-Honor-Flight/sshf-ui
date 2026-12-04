/**
 * Flight list grouping and filter helpers (#329).
 */

/** @typedef {'upcoming' | 'past' | 'all'} ScopeFilter */
/** @typedef {'all' | 'active' | 'completed'} StatusFilter */

/**
 * @param {Date} date
 * @returns {string} YYYY-MM-DD in local calendar
 */
export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * A flight dated before today is past; today and future dates are upcoming.
 * @param {{ flight_date: string }} flight
 * @param {Date} [today]
 */
export function isPastFlight(flight, today = new Date()) {
  const todayKey = toDateKey(today);
  return String(flight.flight_date).slice(0, 10) < todayKey;
}

/**
 * @param {Array<{ flight_date: string }>} flights
 * @param {Date} [today]
 */
export function partitionByTimeline(flights, today = new Date()) {
  const upcoming = [];
  const past = [];
  for (const flight of flights) {
    if (isPastFlight(flight, today)) {
      past.push(flight);
    } else {
      upcoming.push(flight);
    }
  }
  upcoming.sort((a, b) => a.flight_date.localeCompare(b.flight_date));
  past.sort((a, b) => b.flight_date.localeCompare(a.flight_date));
  return { upcoming, past };
}

/**
 * @param {Array<{ flight_date: string }>} flights
 */
export function getFlightYears(flights) {
  const years = new Set();
  for (const flight of flights) {
    const year = String(flight.flight_date).slice(0, 4);
    if (year) years.add(year);
  }
  return [...years].sort((a, b) => Number(b) - Number(a));
}

/**
 * @param {Array<{ name: string, completed: boolean, flight_date: string }>} flights
 * @param {{ search?: string, status?: StatusFilter, year?: string }} filters
 */
export function applyFlightFilters(flights, filters = {}) {
  const { search = '', status = 'all', year = 'all' } = filters;
  let result = [...flights];

  if (year && year !== 'all') {
    result = result.filter((f) => String(f.flight_date).startsWith(String(year)));
  }

  if (status === 'active') {
    result = result.filter((f) => !f.completed);
  } else if (status === 'completed') {
    result = result.filter((f) => f.completed);
  }

  if (search) {
    const q = search.toLowerCase();
    result = result.filter((f) => f.name.toLowerCase().includes(q));
  }

  return result;
}

/**
 * @param {Array<{ flight_date: string }>} flights
 * @param {Date} [today]
 */
export function getScopeCounts(flights, today = new Date()) {
  const { upcoming, past } = partitionByTimeline(flights, today);
  return {
    upcoming: upcoming.length,
    past: past.length,
    all: flights.length,
  };
}