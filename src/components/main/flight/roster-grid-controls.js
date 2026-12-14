import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import {
  DEFAULT_ROSTER_CONTROLS,
  loadFlightRosterControls,
} from '@/components/main/flight/flight-roster-controls-storage';

function parseBoolean(raw, fallback) {
  if (raw == null || raw === '') {
    return fallback;
  }
  if (raw === '1' || raw === 'true') {
    return true;
  }
  if (raw === '0' || raw === 'false') {
    return false;
  }
  return fallback;
}

function serializeBoolean(value, fallback) {
  if (value === fallback) {
    return '';
  }
  return value ? '1' : '0';
}

function parseStringArray(raw) {
  if (raw == null || raw === '') {
    return [];
  }
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function serializeStringArray(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return '';
  }
  return value.join(',');
}

export const ROSTER_GRID_CONTROLS = {
  view: {
    defaultValue: ACTIVITY_PRESETS.OPS,
    parse: (raw) => {
      if (raw == null || raw === '') {
        return ACTIVITY_PRESETS.OPS;
      }
      return Object.values(ACTIVITY_PRESETS).includes(raw) ? raw : ACTIVITY_PRESETS.OPS;
    },
    serialize: (value) => (value == null || value === '' || value === ACTIVITY_PRESETS.OPS ? '' : String(value)),
  },
  status: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.statusFilter,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.statusFilter : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.statusFilter ? '' : String(value),
  },
  name: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.nameFilter,
    parse: (raw) => (raw == null ? DEFAULT_ROSTER_CONTROLS.nameFilter : raw),
    serialize: (value) => (value == null || value === '' ? '' : String(value)),
  },
  bus: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.busFilter,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.busFilter : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.busFilter ? '' : String(value),
  },
  crew: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.crewFilter,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.crewFilter : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.crewFilter ? '' : String(value),
  },
  plane: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.planeFilter,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.planeFilter : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.planeFilter ? '' : String(value),
  },
  caller: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.assignedCallerFilter,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.assignedCallerFilter : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.assignedCallerFilter ? '' : String(value),
  },
  sort: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.sortBy,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.sortBy : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.sortBy ? '' : String(value),
  },
  noGuardian: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.noGuardianOnly,
    parse: (raw) => parseBoolean(raw, DEFAULT_ROSTER_CONTROLS.noGuardianOnly),
    serialize: (value) => serializeBoolean(value, DEFAULT_ROSTER_CONTROLS.noGuardianOnly),
  },
  trainingTypes: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.trainingTypeFilter,
    parse: parseStringArray,
    serialize: serializeStringArray,
  },
  trainingFocus: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.trainingGuardiansFocus,
    parse: (raw) => parseBoolean(raw, DEFAULT_ROSTER_CONTROLS.trainingGuardiansFocus),
    serialize: (value) => serializeBoolean(value, DEFAULT_ROSTER_CONTROLS.trainingGuardiansFocus),
  },
  missingMail: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.missingMailOnly,
    parse: (raw) => parseBoolean(raw, DEFAULT_ROSTER_CONTROLS.missingMailOnly),
    serialize: (value) => serializeBoolean(value, DEFAULT_ROSTER_CONTROLS.missingMailOnly),
  },
  mailFocus: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.mailCallVeteransFocus,
    parse: (raw) => parseBoolean(raw, DEFAULT_ROSTER_CONTROLS.mailCallVeteransFocus),
    serialize: (value) => serializeBoolean(value, DEFAULT_ROSTER_CONTROLS.mailCallVeteransFocus),
  },
  issue: {
    defaultValue: DEFAULT_ROSTER_CONTROLS.issueTypeFilter,
    parse: (raw) => (raw == null || raw === '' ? DEFAULT_ROSTER_CONTROLS.issueTypeFilter : raw),
    serialize: (value) =>
      value == null || value === '' || value === DEFAULT_ROSTER_CONTROLS.issueTypeFilter ? '' : String(value),
  },
};

const ROSTER_URL_KEYS = Object.keys(ROSTER_GRID_CONTROLS);

export function rosterUrlHasControlParams(searchParams) {
  return ROSTER_URL_KEYS.some((key) => searchParams.get(key) != null);
}

/** Whether `issueTypeFilter` appears in loaded issue-type options for the current flight. */
export function rosterIssueTypeFilterIsValid(issueTypeFilter, issueTypeOptions) {
  if (!issueTypeFilter || issueTypeFilter === 'all') {
    return true;
  }
  return (issueTypeOptions ?? []).some((option) => option.id === issueTypeFilter);
}

export function buildRosterControlsFromUrl(values) {
  return {
    nameFilter: values.name ?? DEFAULT_ROSTER_CONTROLS.nameFilter,
    statusFilter: values.status ?? DEFAULT_ROSTER_CONTROLS.statusFilter,
    busFilter: values.bus ?? DEFAULT_ROSTER_CONTROLS.busFilter,
    crewFilter: values.crew ?? DEFAULT_ROSTER_CONTROLS.crewFilter,
    planeFilter: values.plane ?? DEFAULT_ROSTER_CONTROLS.planeFilter,
    assignedCallerFilter: values.caller ?? DEFAULT_ROSTER_CONTROLS.assignedCallerFilter,
    sortBy: values.sort ?? DEFAULT_ROSTER_CONTROLS.sortBy,
    noGuardianOnly: values.noGuardian ?? DEFAULT_ROSTER_CONTROLS.noGuardianOnly,
    trainingTypeFilter: values.trainingTypes ?? DEFAULT_ROSTER_CONTROLS.trainingTypeFilter,
    trainingGuardiansFocus: values.trainingFocus ?? DEFAULT_ROSTER_CONTROLS.trainingGuardiansFocus,
    missingMailOnly: values.missingMail ?? DEFAULT_ROSTER_CONTROLS.missingMailOnly,
    mailCallVeteransFocus: values.mailFocus ?? DEFAULT_ROSTER_CONTROLS.mailCallVeteransFocus,
    issueTypeFilter: values.issue ?? DEFAULT_ROSTER_CONTROLS.issueTypeFilter,
    activityPreset: values.view ?? ACTIVITY_PRESETS.OPS,
  };
}

export function buildRosterUrlUpdatesFromSaved(flightId, savedPreset) {
  const saved = loadFlightRosterControls(flightId);
  return {
    view: savedPreset,
    status: saved.statusFilter,
    name: saved.nameFilter,
    bus: saved.busFilter,
    crew: saved.crewFilter,
    plane: saved.planeFilter,
    caller: saved.assignedCallerFilter,
    sort: saved.sortBy,
    noGuardian: saved.noGuardianOnly,
    trainingTypes: saved.trainingTypeFilter,
    trainingFocus: saved.trainingGuardiansFocus,
    missingMail: saved.missingMailOnly,
    mailFocus: saved.mailCallVeteransFocus,
    issue: saved.issueTypeFilter,
  };
}

export function rosterSavedControlsDifferFromDefaults(flightId, savedPreset) {
  const saved = loadFlightRosterControls(flightId);
  const defaults = DEFAULT_ROSTER_CONTROLS;
  const differs =
    Object.entries(defaults).some(([key, value]) => {
      const current = saved[key];
      if (Array.isArray(value)) {
        return JSON.stringify(current) !== JSON.stringify(value);
      }
      return current !== value;
    }) || savedPreset !== ACTIVITY_PRESETS.OPS;
  return differs;
}