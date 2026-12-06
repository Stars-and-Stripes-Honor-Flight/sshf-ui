/**
 * Record data the UI keeps in browser storage for the signed-in user.
 * Every path that ends a session must call clearSessionData() so the next
 * person at the browser cannot read it from the sign-in page.
 */
import { FLIGHT_ROSTER_CONTROLS_STORAGE_PREFIX } from '@/components/main/flight/flight-roster-controls-storage';
import { LAST_QUERY_STORAGE_KEY, SAVED_QUERIES_STORAGE_KEY } from '@/lib/query-storage';

export const USER_DATA_STORAGE_KEY = 'user-data';
export const FLIGHTS_LIST_STORAGE_KEY = 'flights-list';
export const PAIRING_VETERAN_STORAGE_KEY = 'pairingVeteranId';
export const FLIGHT_STATS_EXPANDED_STORAGE_PREFIX = 'flight-stats-expanded-';
export const FLIGHT_STOPS_EXPANDED_STORAGE_PREFIX = 'flight-stops-expanded-';

const LOCAL_KEYS = [
  USER_DATA_STORAGE_KEY,
  FLIGHTS_LIST_STORAGE_KEY,
  SAVED_QUERIES_STORAGE_KEY,
  LAST_QUERY_STORAGE_KEY,
];
const LOCAL_PREFIXES = [FLIGHT_ROSTER_CONTROLS_STORAGE_PREFIX];

const SESSION_KEYS = [
  SAVED_QUERIES_STORAGE_KEY,
  LAST_QUERY_STORAGE_KEY,
  PAIRING_VETERAN_STORAGE_KEY,
];
// Expanded-section flags are keyed by flight document id.
const SESSION_PREFIXES = [
  FLIGHT_ROSTER_CONTROLS_STORAGE_PREFIX,
  FLIGHT_STATS_EXPANDED_STORAGE_PREFIX,
  FLIGHT_STOPS_EXPANDED_STORAGE_PREFIX,
];

let sessionGeneration = 0;

function clearStorage(getStorage, keys, prefixes) {
  try {
    const storage = getStorage();
    const doomed = new Set(keys);
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
        doomed.add(key);
      }
    }
    doomed.forEach((key) => storage.removeItem(key));
  } catch {
    console.error('Failed to clear session data from browser storage');
  }
}

/**
 * Remove every record-bearing value the UI has written to browser storage.
 * Also ends the current session generation so in-flight requests that
 * resolve afterwards do not write their results back.
 */
export function clearSessionData() {
  sessionGeneration += 1;

  if (typeof window === 'undefined') {
    return;
  }

  clearStorage(() => window.localStorage, LOCAL_KEYS, LOCAL_PREFIXES);
  clearStorage(() => window.sessionStorage, SESSION_KEYS, SESSION_PREFIXES);
}

/**
 * Capture the current session before an async request. The returned function
 * reports false once clearSessionData() has run, so callers can drop a
 * response instead of persisting it after sign-out.
 * @returns {() => boolean}
 */
export function createSessionDataGuard() {
  const generation = sessionGeneration;
  return () => generation === sessionGeneration;
}
