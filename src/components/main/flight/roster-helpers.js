/**
 * Helper functions for filtering and sorting flight roster pairs
 */

import { normalizeTrainingType } from '@/components/main/flight/training-check-in-helpers';

/**
 * Get the assigned-to caller value from a person
 * @param {Object} person - The person object
 * @returns {string} The assigned caller name
 */
export function getAssignedTo(person) {
  const raw = person?.assigned_to ?? person?.call?.assigned_to ?? '';
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Veteran flight group for roster display and sort (trimmed; empty when missing or guardian).
 * @param {Object|undefined|null} person
 * @returns {string}
 */
export function getVeteranGroup(person) {
  if (!person || person.type !== 'Veteran') {
    return '';
  }
  return (person.group ?? '').trim();
}

/**
 * Flight group used when sorting pairs (veteran's group).
 * @param {Object} pair
 * @returns {string}
 */
export function getPairSortGroup(pair) {
  const veteran = pair.people?.find((p) => p.type === 'Veteran');
  return getVeteranGroup(veteran);
}

/**
 * Guardian medical experience for display and sort (trimmed; empty when missing, blank, or "false").
 * @param {string|undefined|null} medExprnc
 * @returns {string}
 */
export function normalizeMedExprnc(medExprnc) {
  const trimmed = (medExprnc ?? '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'false') {
    return '';
  }
  return trimmed;
}

/**
 * Guardian med experience used when sorting pairs.
 * @param {Object} pair
 * @returns {string}
 */
export function getPairSortMedExprnc(pair) {
  const guardian = pair.people?.find((person) => person.type === 'Guardian');
  return normalizeMedExprnc(guardian?.med_exprnc);
}

/**
 * Normalize a seat string for display-independent comparison (trim, uppercase letter).
 * @param {string|undefined|null} seat
 * @returns {string}
 */
function normalizeSeatString(seat) {
  return (seat ?? '').trim();
}

/**
 * Parse a seat label into row number and row letter, or null when not parseable.
 * Accepts one- or two-digit row with optional leading zero, e.g. 04A, 3A, 11B.
 * @param {string|undefined|null} seat
 * @returns {{ row: number, letter: string } | null}
 */
export function parseSeatNumber(seat) {
  const normalized = normalizeSeatString(seat);
  if (!normalized) {
    return null;
  }

  const match = normalized.match(/^(\d+)\s*([A-Za-z])$/);
  if (!match) {
    return null;
  }

  return {
    row: Number.parseInt(match[1], 10),
    letter: match[2].toUpperCase(),
  };
}

/**
 * Seat used for roster sort: veteran's seat when set, otherwise guardian's.
 * @param {Object} pair - Flight roster pair
 * @returns {string}
 */
export function getPairSortSeat(pair) {
  const veteran = pair.people?.find((p) => p.type === 'Veteran');
  const guardian = pair.people?.find((p) => p.type === 'Guardian');

  const veteranSeat = normalizeSeatString(veteran?.seat);
  if (veteranSeat) {
    return veteranSeat;
  }

  return normalizeSeatString(guardian?.seat);
}

/**
 * Plane label derived from a bus assignment (Alpha1–5 → Alpha, Bravo1–5 → Bravo, else None).
 * @param {string|undefined|null} bus
 * @returns {'Alpha' | 'Bravo' | 'None'}
 */
export function getPlaneFromBus(bus) {
  const normalized = (bus ?? '').trim();
  if (!normalized || normalized === 'None') {
    return 'None';
  }
  if (normalized.startsWith('Alpha')) {
    return 'Alpha';
  }
  if (normalized.startsWith('Bravo')) {
    return 'Bravo';
  }
  return 'None';
}

/**
 * Plane used for roster sort and filtering (from pair bus via getPairSortBus).
 * @param {Object} pair
 * @returns {'Alpha' | 'Bravo' | 'None'}
 */
export function getPairSortPlane(pair) {
  return getPlaneFromBus(getPairSortBus(pair));
}

/**
 * True when the roster includes at least one Alpha and one Bravo pair (shows Plane filter).
 * @param {Array} pairs
 * @returns {boolean}
 */
export function flightHasBothPlanes(pairs) {
  let hasAlpha = false;
  let hasBravo = false;

  for (const pair of pairs || []) {
    const plane = getPairSortPlane(pair);
    if (plane === 'Alpha') {
      hasAlpha = true;
    } else if (plane === 'Bravo') {
      hasBravo = true;
    }
    if (hasAlpha && hasBravo) {
      return true;
    }
  }

  return false;
}

const PLANE_SORT_RANK = { Alpha: 0, Bravo: 1, None: 2 };

/**
 * Compare two pairs for seat sort: plane (Alpha, Bravo, None), seat, then veteran name.
 * @param {Object} pairA
 * @param {Object} pairB
 * @returns {number}
 */
export function comparePairsForSeatSort(pairA, pairB) {
  const planeA = getPairSortPlane(pairA);
  const planeB = getPairSortPlane(pairB);
  const planeRankA = PLANE_SORT_RANK[planeA] ?? PLANE_SORT_RANK.None;
  const planeRankB = PLANE_SORT_RANK[planeB] ?? PLANE_SORT_RANK.None;

  if (planeRankA !== planeRankB) {
    return planeRankA - planeRankB;
  }

  const bySeat = compareSeatNumbers(getPairSortSeat(pairA), getPairSortSeat(pairB));
  if (bySeat !== 0) {
    return bySeat;
  }

  return getPairSortVeteranName(pairA).localeCompare(getPairSortVeteranName(pairB));
}

/**
 * Bus used for roster sort and filtering: veteran's bus when set, otherwise guardian's.
 * For crew (guardian-only pairs), uses the guardian's bus.
 * @param {Object} pair - Flight roster pair
 * @returns {string} Bus assignment or 'None' when empty
 */
export function getPairSortBus(pair) {
  const veteran = pair.people?.find((p) => p.type === 'Veteran');
  const guardian = pair.people?.find((p) => p.type === 'Guardian');

  const veteranBus = veteran?.bus;
  if (veteranBus && veteranBus !== 'None' && veteranBus.trim() !== '') {
    return veteranBus;
  }

  const guardianBus = guardian?.bus;
  if (guardianBus && guardianBus !== 'None' && guardianBus.trim() !== '') {
    return guardianBus;
  }

  return 'None';
}

/**
 * Guardian name sort key (last, then first) for a pair; empty when no guardian.
 * @param {Object} pair
 * @returns {string}
 */
export function getPairSortGuardianName(pair) {
  const guardian = pair.people?.find((person) => person.type === 'Guardian');
  if (!guardian) {
    return '';
  }

  const last = (guardian.name_last ?? '').trim();
  const first = (guardian.name_first ?? '').trim();
  return `${last} ${first}`.trim().toLowerCase();
}

/**
 * Veteran name sort key (last, then first) for tie-breaks; empty when no veteran.
 * @param {Object} pair
 * @returns {string}
 */
function getPairSortVeteranName(pair) {
  const veteran = pair.people?.find((person) => person.type === 'Veteran');
  if (!veteran) {
    return '';
  }

  const last = (veteran.name_last ?? '').trim();
  const first = (veteran.name_first ?? '').trim();
  return `${last} ${first}`.trim().toLowerCase();
}

/**
 * Compare two seat labels for roster ordering: row (numeric), then letter.
 * Empty or unparseable seats sort after valid seats.
 * @param {string} seatA
 * @param {string} seatB
 * @returns {number}
 */
export function compareSeatNumbers(seatA, seatB) {
  const parsedA = parseSeatNumber(seatA);
  const parsedB = parseSeatNumber(seatB);

  if (!parsedA && !parsedB) {
    return normalizeSeatString(seatA).localeCompare(normalizeSeatString(seatB));
  }
  if (!parsedA) {
    return 1;
  }
  if (!parsedB) {
    return -1;
  }

  if (parsedA.row !== parsedB.row) {
    return parsedA.row - parsedB.row;
  }

  return parsedA.letter.localeCompare(parsedB.letter);
}

/**
 * True when the pair has a veteran and no guardian at all.
 * Crew (guardian-only) rows are not unpaired veterans.
 * A no-fly / meet-in-DC guardian who is on the pair still counts as paired.
 * A recorded partner who is not on this flight (`missingPairedPerson`) is
 * Missing Person, not an unpaired veteran.
 * @param {Object} pair
 * @returns {boolean}
 */
export function veteranHasNoGuardian(pair) {
  if (pair?.missingPairedPerson) {
    return false;
  }

  const people = pair?.people;
  if (!Array.isArray(people)) {
    return false;
  }

  const hasVeteran = people.some((person) => person?.type === 'Veteran');
  const hasGuardian = people.some((person) => person?.type === 'Guardian');
  return hasVeteran && !hasGuardian;
}

/**
 * Get detailed list of status issues for a pair
 * @param {Object} pair - The pair object
 * @returns {Array} Array of issue objects { id, label, severity, personType }
 */
export function getPairStatusIssues(pair) {
  const issues = [];
  
  // Pair-level issues
  if (pair.busMismatch) {
    issues.push({ id: 'busMismatch', label: 'Bus Mismatch', severity: 'warning' });
  }
  if (pair.missingPairedPerson) {
    issues.push({ id: 'missingPairedPerson', label: 'Missing Person', severity: 'error' });
  }
  if (veteranHasNoGuardian(pair)) {
    issues.push({ id: 'noGuardian', label: 'No Guardian', severity: 'error', personType: 'Veteran' });
  }
  
  // Per-person readiness checks
  const veteran = pair.people.find(p => p.type === 'Veteran');
  const guardian = pair.people.find(p => p.type === 'Guardian');
  if (veteran) {
    if (veteran.confirmed !== true) {
      issues.push({ id: 'veteranNotConfirmed', label: 'Vet Not Confirmed', severity: 'warning', personType: 'Veteran' });
    }
    if (veteran.medical_form === false) {
      issues.push({ id: 'veteranMedicalForm', label: 'Vet Medical Form', severity: 'warning', personType: 'Veteran' });
    }
    if (!veteran.medical_level || veteran.medical_level.trim() === '') {
      issues.push({ id: 'veteranMedicalLevel', label: 'Vet Medical Level', severity: 'warning', personType: 'Veteran' });
    }
    if (!veteran.bus || veteran.bus === 'None') {
      issues.push({ id: 'veteranNoBus', label: 'Vet No Bus', severity: 'warning', personType: 'Veteran' });
    }
  }
  
  // Check guardian
  if (guardian) {
    if (guardian.confirmed !== true) {
      issues.push({ id: 'guardianNotConfirmed', label: 'Grd Not Confirmed', severity: 'warning', personType: 'Guardian' });
    }
    if (guardian.medical_form === false) {
      issues.push({ id: 'guardianMedicalForm', label: 'Grd Medical Form', severity: 'warning', personType: 'Guardian' });
    }
    // Training check: training_complete === false or missing/empty training
    if (guardian.training_complete === false || !guardian.training || guardian.training.trim() === '') {
      issues.push({ id: 'guardianTraining', label: 'Grd Training', severity: 'warning', personType: 'Guardian' });
    }
    if (!guardian.bus || guardian.bus === 'None') {
      issues.push({ id: 'guardianNoBus', label: 'Grd No Bus', severity: 'warning', personType: 'Guardian' });
    }
  }

  if (
    veteran &&
    guardian &&
    guardian.training_complete === true &&
    (guardian.training ?? '').trim() !== '' &&
    veteran.mail_call_received !== true
  ) {
    issues.push({
      id: 'veteranMissingMail',
      label: 'Vet Missing Mail',
      severity: 'warning',
      personType: 'Veteran',
    });
  }
  
  return issues;
}

/**
 * Get all unique assigned callers from pairs
 * @param {Array} pairs - Array of pair objects
 * @returns {Array} Sorted array of unique caller names (excluding empty)
 */
export function getUniqueAssignedCallers(pairs) {
  const callers = new Set();
  
  pairs.forEach(pair => {
    pair.people.forEach(person => {
      const assignedTo = getAssignedTo(person);
      if (assignedTo) {
        callers.add(assignedTo);
      }
    });
  });
  
  return Array.from(callers).sort();
}

/**
 * Check if a pair has validation issues
 * @param {Object} pair - The pair object
 * @returns {boolean} True if the pair has issues
 */
export function pairHasIssues(pair) {
  return getPairStatusIssues(pair).length > 0;
}

/**
 * Issue-type options present on this flight, with counts (highest first, then label).
 * @param {Array} pairs
 * @returns {{ id: string, label: string, count: number }[]}
 */
export function collectFlightIssueTypeOptions(pairs) {
  /** @type {Map<string, { label: string, count: number }>} */
  const byId = new Map();

  for (const pair of pairs || []) {
    for (const issue of getPairStatusIssues(pair)) {
      const current = byId.get(issue.id);
      if (current) {
        current.count += 1;
      } else {
        byId.set(issue.id, { label: issue.label, count: 1 });
      }
    }
  }

  return [...byId.entries()]
    .map(([id, { label, count }]) => ({ id, label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/**
 * Filter pairs based on search criteria
 * @param {Array} pairs - Array of pair objects
 * @param {Object} filters - Filter criteria
 * @param {string} filters.nameFilter - Name search string
 * @param {string} filters.statusFilter - Status filter (all/ok/issues/nofly)
 * @param {string} filters.busFilter - Bus filter
 * @param {string} filters.planeFilter - Plane filter (all/Alpha/Bravo/None)
 * @param {string} filters.assignedCallerFilter - Assigned caller filter
 * @param {boolean} filters.noGuardianOnly - When true, keep only veterans with no guardian
 * @param {string[]} filters.trainingTypeFilter - Guardian training types to keep; empty means all
 * @param {boolean} filters.missingMailOnly - When true, keep only veterans without mail received
 * @param {string} filters.issueTypeFilter - Issue id from getPairStatusIssues(); all means no filter
 * @param {string} filters.crewFilter - Crew filter (all/any or a crew position)
 * @returns {Array} Filtered pairs
 */
function getGuardianCrewPosition(pair) {
  const guardian = pair.people.find((person) => person.type === 'Guardian');
  if (!guardian) {
    return '';
  }

  const position = guardian.crew?.crew_position;
  return typeof position === 'string' ? position.trim() : '';
}

/**
 * Crew guardians are Guardian documents with a non-empty crew.crew_position,
 * matching FlightDetailResult byType (Guardian = missing/empty position).
 * @param {Object} person - Flight detail person row
 * @returns {boolean}
 */
export function isCrewGuardian(person) {
  if (person?.type !== 'Guardian') {
    return false;
  }
  const position = person.crew?.crew_position;
  return typeof position === 'string' && position !== '';
}

export function filterPairs(pairs, filters) {
  const {
    nameFilter = '',
    statusFilter = 'all',
    busFilter = 'all',
    planeFilter = 'all',
    assignedCallerFilter = 'all',
    crewFilter = 'all',
    noGuardianOnly = false,
    trainingTypeFilter = [],
    missingMailOnly = false,
    issueTypeFilter = 'all',
  } = filters;
  
  return pairs.filter(pair => {
    const veteran = pair.people.find(p => p.type === 'Veteran');
    const guardian = pair.people.find(p => p.type === 'Guardian');
    
    // Name filter: search in name, phone, and city
    if (nameFilter) {
      const searchLower = nameFilter.toLowerCase();
      const veteranMatches = veteran && (
        `${veteran.name_first} ${veteran.name_last}`.toLowerCase().includes(searchLower) ||
        (veteran.phone_mbl || '').toLowerCase().includes(searchLower) ||
        (veteran.city || '').toLowerCase().includes(searchLower)
      );
      const guardianMatches = guardian && (
        `${guardian.name_first} ${guardian.name_last}`.toLowerCase().includes(searchLower) ||
        (guardian.phone_mbl || '').toLowerCase().includes(searchLower) ||
        (guardian.city || '').toLowerCase().includes(searchLower)
      );
      
      if (!veteranMatches && !guardianMatches) {
        return false;
      }
    }
    
    // Status filter
    if (statusFilter === 'ok' && pairHasIssues(pair)) {
      return false;
    }
    if (statusFilter === 'issues') {
      const hasNoBus = pair.people.some(p => !p.bus || p.bus === 'None');
      if (!pairHasIssues(pair) && !hasNoBus) {
        return false;
      }
    }
    if (statusFilter === 'nofly') {
      const hasNoFly = pair.people.some(p => p.nofly);
      if (!hasNoFly) {
        return false;
      }
    }
    
    // Bus filter
    if (busFilter !== 'all') {
      const pairBus = getPairSortBus(pair);
      if (pairBus !== busFilter) {
        return false;
      }
    }

    if (crewFilter !== 'all') {
      const crewPosition = getGuardianCrewPosition(pair);
      if (crewFilter === 'any') {
        if (!crewPosition) {
          return false;
        }
      } else if (crewPosition !== crewFilter) {
        return false;
      }
    }

    if (planeFilter !== 'all') {
      const pairPlane = getPairSortPlane(pair);
      if (pairPlane !== planeFilter) {
        return false;
      }
    }
    
    // Assigned caller filter
    if (assignedCallerFilter !== 'all') {
      const veteranCaller = getAssignedTo(veteran);
      const guardianCaller = guardian ? getAssignedTo(guardian) : '';
      if (veteranCaller !== assignedCallerFilter && guardianCaller !== assignedCallerFilter) {
        return false;
      }
    }

    if (noGuardianOnly && !veteranHasNoGuardian(pair)) {
      return false;
    }

    if (Array.isArray(trainingTypeFilter) && trainingTypeFilter.length > 0) {
      const selected = new Set(trainingTypeFilter.map((type) => String(type).trim()));
      const training = (guardian?.training ?? '').trim();
      if (!selected.has(training)) {
        return false;
      }
    }

    if (missingMailOnly) {
      if (!veteran || veteran.mail_call_received === true) {
        return false;
      }
    }

    if (issueTypeFilter && issueTypeFilter !== 'all') {
      if (!getPairStatusIssues(pair).some((issue) => issue.id === issueTypeFilter)) {
        return false;
      }
    }
    
    return true;
  });
}

const PREFERRED_TRAINING_TYPES = ['Main', 'Web', 'Alt', 'Previous', 'Phone', 'Make-up', 'None'];

/**
 * Training-type choices for the roster filter.
 * Main and Web are always offered. Alt and any other type appear when a guardian has that value.
 * @param {Array} pairs
 * @returns {string[]}
 */
export function getTrainingTypeOptions(pairs) {
  const present = new Set(['Main', 'Web']);

  for (const pair of pairs || []) {
    const guardian = pair.people?.find((person) => person.type === 'Guardian');
    const training = normalizeTrainingType(guardian?.training);
    if (training) {
      present.add(training);
    }
  }

  const preferred = PREFERRED_TRAINING_TYPES.filter((type) => present.has(type));
  const extras = [...present]
    .filter((type) => !PREFERRED_TRAINING_TYPES.includes(type))
    .sort((left, right) => left.localeCompare(right));

  return [...preferred, ...extras];
}

/**
 * Sort pairs based on the sort criteria
 * Most sort keys use the veteran in the pair; seat uses veteran seat or guardian when absent.
 * @param {Array} pairs - Array of pair objects
 * @param {string} sortBy - Sort criteria (name/guardianName/bus/assignment/group/medExprnc/status/seat)
 * @returns {Array} Sorted pairs (new array)
 */
export function sortPairs(pairs, sortBy) {
  const sorted = [...pairs];
  
  switch (sortBy) {
    case 'name':
      sorted.sort((a, b) =>
        getPairSortVeteranName(a).localeCompare(getPairSortVeteranName(b))
      );
      break;

    case 'guardianName':
      sorted.sort((a, b) => {
        const hasGuardianA = a.people?.some((person) => person.type === 'Guardian') ?? false;
        const hasGuardianB = b.people?.some((person) => person.type === 'Guardian') ?? false;

        if (hasGuardianA !== hasGuardianB) {
          return hasGuardianA ? -1 : 1;
        }

        if (hasGuardianA) {
          const byGuardian = getPairSortGuardianName(a).localeCompare(getPairSortGuardianName(b));
          if (byGuardian !== 0) {
            return byGuardian;
          }
        }

        return getPairSortVeteranName(a).localeCompare(getPairSortVeteranName(b));
      });
      break;
      
    case 'bus':
      sorted.sort((a, b) => {
        const busA = getPairSortBus(a);
        const busB = getPairSortBus(b);
        return busA.localeCompare(busB);
      });
      break;
      
    case 'assignment':
      sorted.sort((a, b) => {
        const vetA = a.people.find(p => p.type === 'Veteran');
        const vetB = b.people.find(p => p.type === 'Veteran');
        const assignA = getAssignedTo(vetA).toLowerCase();
        const assignB = getAssignedTo(vetB).toLowerCase();
        return assignA.localeCompare(assignB);
      });
      break;

    case 'group':
      sorted.sort((a, b) => {
        const groupA = getPairSortGroup(a).toLowerCase();
        const groupB = getPairSortGroup(b).toLowerCase();
        return groupA.localeCompare(groupB);
      });
      break;

    case 'medExprnc':
      sorted.sort((a, b) => {
        const medA = getPairSortMedExprnc(a);
        const medB = getPairSortMedExprnc(b);
        const blankA = !medA;
        const blankB = !medB;

        if (blankA !== blankB) {
          return blankA ? 1 : -1;
        }

        if (!blankA) {
          const byMed = medA.toLowerCase().localeCompare(medB.toLowerCase());
          if (byMed !== 0) {
            return byMed;
          }
        }

        return getPairSortVeteranName(a).localeCompare(getPairSortVeteranName(b));
      });
      break;
      
    case 'status':
      sorted.sort((a, b) => {
        const hasIssuesA = pairHasIssues(a);
        const hasIssuesB = pairHasIssues(b);
        
        // Issues first, then OK
        if (hasIssuesA && !hasIssuesB) return -1;
        if (!hasIssuesA && hasIssuesB) return 1;
        
        // Within same status, sort by veteran name
        const vetA = a.people.find(p => p.type === 'Veteran');
        const vetB = b.people.find(p => p.type === 'Veteran');
        const nameA = vetA ? `${vetA.name_last} ${vetA.name_first}`.toLowerCase() : '';
        const nameB = vetB ? `${vetB.name_last} ${vetB.name_first}`.toLowerCase() : '';
        return nameA.localeCompare(nameB);
      });
      break;

    case 'seat':
      sorted.sort((a, b) => comparePairsForSeatSort(a, b));
      break;
      
    default:
      // No sort
      break;
  }
  
  return sorted;
}
