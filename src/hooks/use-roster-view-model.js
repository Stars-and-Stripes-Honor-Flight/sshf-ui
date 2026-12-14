'use client';

import * as React from 'react';

import { buildRosterPairFilters, deriveRosterFacts } from '@/components/main/flight/roster-view-model';
import { filterPairs, sortPairs } from '@/components/main/flight/roster-helpers';

/**
 * Memoized roster list. Pair-only facts stay put when a filter or sort changes.
 * Sorting does not filter again.
 * @param {Array} pairs
 * @param {object} controls
 */
export function useRosterViewModel(pairs, controls) {
  const {
    nameFilter,
    statusFilter,
    busFilter,
    crewFilter,
    planeFilter,
    assignedCallerFilter,
    noGuardianOnly,
    activityPreset,
    trainingTypeFilter,
    missingMailOnly,
    issueTypeFilter,
    sortBy,
  } = controls;

  const facts = React.useMemo(() => deriveRosterFacts(pairs), [pairs]);

  const filteredPairs = React.useMemo(
    () =>
      filterPairs(
        pairs || [],
        buildRosterPairFilters({
          nameFilter,
          statusFilter,
          busFilter,
          crewFilter,
          planeFilter,
          assignedCallerFilter,
          noGuardianOnly,
          activityPreset,
          trainingTypeFilter,
          missingMailOnly,
          issueTypeFilter,
        })
      ),
    [
      pairs,
      nameFilter,
      statusFilter,
      busFilter,
      crewFilter,
      planeFilter,
      assignedCallerFilter,
      noGuardianOnly,
      activityPreset,
      trainingTypeFilter,
      missingMailOnly,
      issueTypeFilter,
    ]
  );

  const sortedPairs = React.useMemo(() => sortPairs(filteredPairs, sortBy), [filteredPairs, sortBy]);

  return {
    busOptions: facts.busOptions,
    callers: facts.callers,
    trainingTypeOptions: facts.trainingTypeOptions,
    statusCounts: facts.statusCounts,
    filteredPairs,
    sortedPairs,
  };
}
