/**
 * Pure roster list derivations. FlightRosterSection memoizes these so a render
 * that does not change pairs or filters does not filter or scan issues again.
 */
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import {
  filterPairs,
  getTrainingTypeOptions,
  getUniqueAssignedCallers,
  sortPairs,
} from '@/components/main/flight/roster-helpers';
import { countRosterScopePairs } from '@/components/main/flight/roster-toolbar-helpers';

/**
 * Buses that appear on this flight, excluding None and blanks.
 * @param {Array} pairs
 * @returns {string[]}
 */
export function getRosterBusOptions(pairs) {
  return Array.from(
    new Set(
      (pairs || []).flatMap((pair) => pair.people.map((person) => person.bus)).filter((bus) => bus && bus !== 'None')
    )
  ).sort();
}

/**
 * Filter arguments for filterPairs. Training-type and missing-mail filters
 * apply only in those activity views.
 * @param {object} controls
 */
export function buildRosterPairFilters(controls = {}) {
  const {
    nameFilter = '',
    statusFilter = 'all',
    busFilter = 'all',
    crewFilter = 'all',
    planeFilter = 'all',
    assignedCallerFilter = 'all',
    noGuardianOnly = false,
    activityPreset,
    trainingTypeFilter = [],
    missingMailOnly = false,
    issueTypeFilter = 'all',
  } = controls;

  return {
    nameFilter,
    statusFilter,
    busFilter,
    crewFilter,
    planeFilter,
    assignedCallerFilter,
    noGuardianOnly,
    trainingTypeFilter: activityPreset === ACTIVITY_PRESETS.TRAINING ? trainingTypeFilter : [],
    missingMailOnly: activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly,
    issueTypeFilter,
  };
}

/** Counts and choice lists that depend only on the flight's pairs. */
export function deriveRosterFacts(pairs) {
  const safePairs = pairs || [];
  return {
    busOptions: getRosterBusOptions(safePairs),
    callers: getUniqueAssignedCallers(safePairs),
    trainingTypeOptions: getTrainingTypeOptions(safePairs),
    statusCounts: countRosterScopePairs(safePairs),
  };
}

/** Filtered rows, then the active sort. */
export function deriveRosterRows(pairs, controls = {}) {
  const filteredPairs = filterPairs(pairs || [], buildRosterPairFilters(controls));
  return {
    filteredPairs,
    sortedPairs: sortPairs(filteredPairs, controls.sortBy),
  };
}

export function deriveRosterView(pairs, controls = {}) {
  return {
    ...deriveRosterFacts(pairs),
    ...deriveRosterRows(pairs, controls),
  };
}
