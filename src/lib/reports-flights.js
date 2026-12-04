/**
 * Pick the soonest flight on or after today from a getFlightsSorted() list.
 * @param {{ _id: string; flight_date?: string }[]} flights
 * @param {Date} [now]
 * @returns {string} flight document _id, or '' when none qualify
 */
export function defaultUpcomingFlightId(flights, now = new Date()) {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const cutoff = todayStart.getTime();

  let bestId = '';
  let bestTime = Number.POSITIVE_INFINITY;

  for (const flight of flights ?? []) {
    if (!flight?.flight_date) {
      continue;
    }
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(flight.flight_date);
    const time = dateOnly
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])).getTime()
      : new Date(flight.flight_date).getTime();
    if (Number.isNaN(time) || time < cutoff) {
      continue;
    }
    if (time < bestTime) {
      bestTime = time;
      bestId = flight._id;
    }
  }

  return bestId;
}

/**
 * @param {{ _id: string; name?: string }[]} flights
 * @param {string} flightId
 * @returns {string}
 */
export function flightNameForId(flights, flightId) {
  const match = (flights ?? []).find((flight) => flight._id === flightId);
  return match?.name ?? '';
}