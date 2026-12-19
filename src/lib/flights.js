import { reportApiError } from '@/lib/api-error';

/**
 * Get flights from local storage
 * Returns the cached flights list or an empty array if not available
 */
export const getFlights = () => {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const flights = localStorage.getItem('flights-list');
    return flights ? JSON.parse(flights) : [];
  } catch (error) {
    console.error('Failed to parse flights from local storage:', error);
    return [];
  }
};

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
 * Refresh flights in local storage
 * Fetches fresh data from API
 */
export const FLIGHTS_UPDATED_EVENT = 'sshf:flights-updated';

function notifyFlightsUpdated(flights) {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(FLIGHTS_UPDATED_EVENT, { detail: flights }));
}

export const refreshFlights = async () => {
  try {
    const { api } = await import('@/lib/api');
    const flights = await api.listFlights();
    localStorage.setItem('flights-list', JSON.stringify(flights));
    notifyFlightsUpdated(flights);
    return flights;
  } catch (error) {
    console.error('Failed to refresh flights:', error);
    reportApiError(error, "Couldn't refresh the flight list.");
    return getFlights();
  }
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
