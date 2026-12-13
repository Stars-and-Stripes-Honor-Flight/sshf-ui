import {
  FLIGHT_LIST_DEFAULT_SCOPE,
  FLIGHT_LIST_SCOPES,
  FLIGHT_SCOPE_STATUS,
} from '@/components/main/flight/flights-list-helpers';

function parseScope(value) {
  if (value === FLIGHT_LIST_SCOPES.PAST || value === FLIGHT_LIST_SCOPES.ALL) {
    return value;
  }
  return FLIGHT_LIST_DEFAULT_SCOPE;
}

export const FLIGHTS_GRID_CONTROLS = {
  search: { defaultValue: '' },
  year: {
    defaultValue: 'all',
    parse: (raw) => (raw == null || raw === '' ? 'all' : raw),
    serialize: (value) => (value == null || value === '' || value === 'all' ? '' : String(value)),
  },
  status: {
    defaultValue: FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ACTIVE],
    parse: (raw) => {
      if (raw == null || raw === '') {
        return FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ACTIVE];
      }
      return raw;
    },
    serialize: (value) => {
      if (value == null || value === '' || value === FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ACTIVE]) {
        return '';
      }
      return String(value);
    },
  },
  scope: {
    defaultValue: FLIGHT_LIST_DEFAULT_SCOPE,
    parse: (raw) => parseScope(raw),
    serialize: (value) => (value == null || value === '' || value === FLIGHT_LIST_DEFAULT_SCOPE ? '' : String(value)),
  },
};