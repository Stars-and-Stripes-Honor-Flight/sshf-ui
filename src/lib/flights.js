import { api } from '@/lib/api';
import { reportApiError } from '@/lib/api-error';

const LEGACY_FLIGHTS_STORAGE_KEY = 'flights-list';

export const FLIGHTS_CACHE_TTL_MS = 30 * 60 * 1000;
export const FLIGHTS_UPDATED_EVENT = 'sshf:flights-updated';

let cachedFlights = [];
let flightsFetchedAt = null;
let inflightRefresh = null;
let cacheGeneration = 0;

function scrubLegacyFlightsStorage() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.removeItem(LEGACY_FLIGHTS_STORAGE_KEY);
  } catch (error) {
    console.error('Failed to remove legacy flights cache from local storage:', error);
  }
}

function notifyFlightsUpdated(flights) {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(FLIGHTS_UPDATED_EVENT, { detail: flights }));
}

/**
 * Get flights from the in-memory cache.
 * Returns the cached flights list or an empty array if not available.
 */
export const getFlights = () => cachedFlights;

/**
 * Get flights sorted by date (most recent first)
 */
export const getFlightsSorted = () => {
  const flights = getFlights();
  return [...flights].sort((a, b) => {
    return new Date(b.flight_date) - new Date(a.flight_date);
  });
};

/**
 * Store flights in memory only, scrub any legacy localStorage entry, and notify listeners.
 */
export const setFlightsCache = (flights, { fetchedAt = Date.now(), notify = true } = {}) => {
  const nextFlights = Array.isArray(flights) ? flights : [];
  cachedFlights = nextFlights;
  flightsFetchedAt = fetchedAt;
  scrubLegacyFlightsStorage();
  if (notify) {
    notifyFlightsUpdated(nextFlights);
  }
  return nextFlights;
};

/**
 * Clear the in-memory flight cache, invalidate any in-flight refresh, and scrub legacy localStorage.
 */
export const clearFlights = ({ notify = true } = {}) => {
  cacheGeneration += 1;
  cachedFlights = [];
  flightsFetchedAt = null;
  inflightRefresh = null;
  scrubLegacyFlightsStorage();
  if (notify) {
    notifyFlightsUpdated([]);
  }
};

/**
 * True when flights have never been fetched (or were cleared) or the cache is at least ttlMs old.
 */
export const isFlightsCacheStale = (ttlMs = FLIGHTS_CACHE_TTL_MS) => {
  return flightsFetchedAt === null || Date.now() - flightsFetchedAt >= ttlMs;
};

/**
 * Refresh flights in memory by fetching fresh data from the API.
 * Deduplicates concurrent calls and discards results if clearFlights() ran while in-flight.
 */
export const refreshFlights = async ({ silent = false } = {}) => {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  const startGen = cacheGeneration;
  const request = (async () => {
    try {
      const flights = await api.listFlights();
      if (cacheGeneration !== startGen) {
        return [];
      }
      return setFlightsCache(flights);
    } catch (error) {
      console.error('Failed to refresh flights:', error);
      if (cacheGeneration === startGen && !silent) {
        reportApiError(error, "Couldn't refresh the flight list.");
      }
      return getFlights();
    } finally {
      if (inflightRefresh === request) {
        inflightRefresh = null;
      }
    }
  })();

  inflightRefresh = request;
  return request;
};

/**
 * Revalidate flights silently in the background if the in-memory cache is stale.
 */
export const refreshFlightsIfStale = async (ttlMs = FLIGHTS_CACHE_TTL_MS) => {
  if (!isFlightsCacheStale(ttlMs)) {
    return getFlights();
  }
  return refreshFlights({ silent: true });
};

/**
 * Format flight name for display by removing SSHF- prefix
 * @param {string} flightName - The flight name to format
 * @returns {string} Formatted flight name without SSHF- prefix
 */
export const formatFlightNameForDisplay = (flightName) => {
  if (!flightName || flightName === 'None' || flightName === 'All') {
    return flightName || 'None';
  }
  return flightName.replace(/^SSHF-/i, '');
};

/**
 * Ensure flight name has SSHF- prefix for API calls
 * @param {string} flightName - The flight name to format
 * @returns {string} Flight name with SSHF- prefix if needed
 */
export const ensureFlightPrefix = (flightName) => {
  if (!flightName || flightName === 'All' || flightName === 'None') {
    return flightName;
  }
  // If it doesn't start with SSHF-, add it
  if (!flightName.match(/^SSHF-/i)) {
    return `SSHF-${flightName}`;
  }
  return flightName;
};
