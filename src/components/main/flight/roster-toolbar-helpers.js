import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { filterPairs } from '@/components/main/flight/roster-helpers';

export const ROSTER_SORT_OPTIONS = [
  { value: 'name', label: 'Veteran name A–Z' },
  { value: 'guardianName', label: 'Guardian last name A–Z' },
  { value: 'bus', label: 'Bus' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'group', label: 'Flight group' },
  { value: 'medExprnc', label: 'Med Exp.' },
  { value: 'status', label: 'Status' },
  { value: 'seat', label: 'Seat' },
];

/**
 * @param {Object} params
 * @returns {number}
 */
/** Counts active selections among the 5 basic Filters popover/sheet fields only. */
export function countSecondaryRosterFilters({
  crewFilter,
  assignedCallerFilter,
  planeFilter,
  showPlaneFilter,
  statusFilter,
  issueTypeFilter,
}) {
  let count = 0;
  if (crewFilter !== 'all') count += 1;
  if (assignedCallerFilter !== 'all') count += 1;
  if (showPlaneFilter && planeFilter !== 'all') count += 1;
  if (statusFilter === 'ok' || statusFilter === 'nofly') count += 1;
  if (issueTypeFilter && issueTypeFilter !== 'all') count += 1;
  return count;
}

/**
 * @param {Object} params
 * @returns {boolean}
 */
export function rosterHasActiveDisplayFilters({
  nameFilter,
  statusFilter,
  busFilter,
  secondaryFilterCount,
  noGuardianOnly,
  activityPreset,
  trainingTypeFilter,
  missingMailOnly,
  trainingGuardiansFocus,
  mailCallVeteransFocus,
  issueTypeFilter,
}) {
  const viewSpecificActive =
    (activityPreset === ACTIVITY_PRESETS.TRAINING &&
      (trainingTypeFilter.length > 0 || !trainingGuardiansFocus)) ||
    (activityPreset === ACTIVITY_PRESETS.MAIL_CALL &&
      (missingMailOnly || !mailCallVeteransFocus));

  return (
    nameFilter.trim() !== '' ||
    statusFilter === 'issues' ||
    busFilter !== 'all' ||
    noGuardianOnly ||
    secondaryFilterCount > 0 ||
    viewSpecificActive ||
    Boolean(issueTypeFilter && issueTypeFilter !== 'all')
  );
}

/**
 * @param {Array} pairs
 * @returns {{ issuesCount: number, allCount: number }}
 */
export function countRosterScopePairs(pairs) {
  const issuesCount = filterPairs(pairs, { statusFilter: 'issues' }).length;
  return { issuesCount, allCount: pairs.length };
}