/** Synced URL state for Flight Details page tests (roster controls in query string). */

import * as React from 'react';

const navigationListeners = new Set();

function bumpNavigationListeners() {
  navigationListeners.forEach((listener) => listener());
}

function readQuery() {
  if (typeof window === 'undefined') {
    return new URLSearchParams();
  }
  return new URLSearchParams(window.location.search);
}

export function resetFlightDetailsNavigationMock(flightId = 'flight-214') {
  if (typeof window !== 'undefined') {
    window.history.pushState({}, '', `/flights/details?id=${flightId}`);
  }
}

export function createFlightDetailsNavigationMock(flightId = 'flight-214') {
  return {
    useSearchParams: () => ({
      get: (key) => readQuery().get(key),
      toString: () => {
        const params = readQuery();
        const copy = new URLSearchParams(params.toString());
        copy.delete('id');
        return copy.toString();
      },
    }),
    useRouter: () => ({
      push: jest.fn(),
      replace: (url) => {
        if (typeof window === 'undefined') {
          return;
        }
        const raw = String(url);
        let params = readQuery();
        if (raw === '/flights/details' || raw === `/flights/details?id=${flightId}`) {
          params = new URLSearchParams(`id=${flightId}`);
        } else if (raw.startsWith('?')) {
          const merged = new URLSearchParams(params.toString());
          const patch = new URLSearchParams(raw.slice(1));
          patch.forEach((value, key) => {
            if (value === '') {
              merged.delete(key);
            } else {
              merged.set(key, value);
            }
          });
          if (!merged.get('id')) {
            merged.set('id', flightId);
          }
          params = merged;
        }
        const query = params.toString();
        window.history.pushState({}, '', query ? `?${query}` : `/flights/details?id=${flightId}`);
        bumpNavigationListeners();
      },
    }),
  };
}

/** Re-renders when roster URL controls commit via router.replace in tests. */
export function FlightDetailsPageUnderTest({ Page }) {
  const [, forceRender] = React.useReducer((version) => version + 1, 0);
  React.useEffect(() => {
    navigationListeners.add(forceRender);
    return () => {
      navigationListeners.delete(forceRender);
    };
  }, []);
  return React.createElement(Page);
}

export function rosterControlParam(key) {
  return readQuery().get(key);
}

export function rosterUrlHas(key, value) {
  return readQuery().get(key) === value;
}

export function rosterControlParam(key) {
  return readQuery().get(key);
}

export function seedRosterControlsInUrl(fields, flightId = 'flight-214') {
  const params = new URLSearchParams(`id=${flightId}`);
  for (const [key, value] of Object.entries(fields)) {
    if (value === false || value === '' || value == null) {
      continue;
    }
    if (value === true) {
      params.set(key, '1');
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length > 0) {
        params.set(key, value.join(','));
      }
      continue;
    }
    params.set(key, String(value));
  }
  const query = params.toString();
  window.history.pushState({}, '', `?${query}`);
  bumpNavigationListeners();
}