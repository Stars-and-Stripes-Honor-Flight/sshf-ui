/** @jest-environment node */

import {
  FLIGHT_LIST_SCOPES,
  collectFlightYears,
  countFlightsByScope,
  filterFlights,
  partitionFlightsForDisplay,
} from '../flights-list-helpers';

const FIXTURE_FLIGHTS = [
  { _id: '1', name: 'SSHF-Spring2099', flight_date: '2099-04-12', capacity: 100, completed: false },
  { _id: '2', name: 'SSHF-Fall2098', flight_date: '2098-10-01', capacity: 80, completed: true },
  { _id: '3', name: 'SSHF-Honor99', flight_date: '2099-03-06', capacity: 180, completed: false },
  { _id: '4', name: 'SSHF-Winter2010', flight_date: '2010-01-15', capacity: 120, completed: true },
];

describe('flights-list-helpers (#329)', () => {
  test('counts active, past, and all flights for the scope switcher', () => {
    expect(countFlightsByScope(FIXTURE_FLIGHTS)).toEqual({ active: 2, past: 2, all: 4 });
  });

  test('filters by search across prefixed and display names', () => {
    const filtered = filterFlights(FIXTURE_FLIGHTS, { search: 'honor99' });
    expect(filtered.map((f) => f._id)).toEqual(['3']);
  });

  test('filters by year and status together', () => {
    const filtered = filterFlights(FIXTURE_FLIGHTS, { year: '2099', status: 'active' });
    expect(filtered.map((f) => f._id)).toEqual(['1', '3']);
  });

  test('collects distinct flight years descending', () => {
    expect(collectFlightYears(FIXTURE_FLIGHTS)).toEqual(['2099', '2098', '2010']);
  });

  test('active scope lists only active flights without a past teaser', () => {
    const result = partitionFlightsForDisplay(FIXTURE_FLIGHTS, { scope: FLIGHT_LIST_SCOPES.ACTIVE });
    expect(result.activeFlights.map((f) => f._id)).toEqual(['3', '1']);
    expect(result.showPastPreview).toBe(false);
    expect(result.pastPreview).toEqual([]);
    expect(result.pastFlights).toEqual([]);
  });

  test('past scope shows only completed flights newest first', () => {
    const result = partitionFlightsForDisplay(FIXTURE_FLIGHTS, { scope: FLIGHT_LIST_SCOPES.PAST });
    expect(result.showActiveSection).toBe(false);
    expect(result.pastFlights.map((f) => f._id)).toEqual(['2', '4']);
  });
});