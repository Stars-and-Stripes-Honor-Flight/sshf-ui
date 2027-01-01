/**
 * The last home search the user ran, kept in sessionStorage only.
 * Separate from saved searches and from the results cache.
 * Never persists query results (PII/medical data).
 */

export const HOME_SEARCH_LAST_KEY = 'sshf-home-search-last';
export const HOME_SEARCH_HANDOFF_EVENT = 'sshf:home-search-handoff';
export const HOME_SEARCH_HANDOFF_PENDING_KEY = 'sshf-home-search-handoff-pending';

const trySession = (operation) => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return operation(sessionStorage);
  } catch (error) {
    console.error('Storage operation failed (session):', error);
    return null;
  }
};

function requestWithoutBookmark(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    return null;
  }
  const next = {};
  if (typeof request.text === 'string' && request.text) {
    next.text = request.text;
  }
  if (Array.isArray(request.types) && request.types.length) {
    next.types = request.types;
  }
  if (Array.isArray(request.conditions) && request.conditions.length) {
    next.conditions = request.conditions;
  }
  if (typeof request.limit === 'number') {
    next.limit = request.limit;
  }
  return Object.keys(next).length ? next : null;
}

function normalize(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return null;
  }
  const payload = {};
  if (state.text) {
    payload.text = state.text;
  }
  if (state.types?.length) {
    payload.types = state.types;
  }
  if (state.conditions?.length) {
    payload.conditions = state.conditions;
  }
  const request = requestWithoutBookmark(state.request);
  if (request) {
    payload.request = request;
  }
  if (Array.isArray(state.trail) && state.index > 0) {
    payload.trail = state.trail.map((entry) => entry ?? null);
    payload.index = state.index;
  }
  if (Object.keys(payload).length === 0) {
    return null;
  }
  return payload;
}

export function serializeHomeSearch(state) {
  const payload = normalize(state);
  return payload ? JSON.stringify(payload) : null;
}

function decode(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }

  const text = typeof payload.text === 'string' ? payload.text : '';
  const types = Array.isArray(payload.types)
    ? payload.types.filter((entry) => typeof entry === 'string')
    : undefined;
  const conditions = Array.isArray(payload.conditions) ? payload.conditions : [];
  const request = requestWithoutBookmark(payload.request);
  let trail = [undefined];
  let index = 0;
  if (Array.isArray(payload.trail) && payload.trail.length) {
    trail = payload.trail.map((entry) => (typeof entry === 'string' && entry ? entry : undefined));
    index = Number.isInteger(payload.index) ? payload.index : 0;
    if (index < 0 || index >= trail.length) {
      index = 0;
    }
  }

  if (!text && !types?.length && !conditions.length && !request) {
    return null;
  }

  const decoded = { text, conditions, trail, index };
  if (types?.length) {
    decoded.types = types;
  }
  if (request) {
    decoded.request = request;
  }
  return decoded;
}

export function readLastHomeSearch() {
  const raw = trySession((storage) => storage.getItem(HOME_SEARCH_LAST_KEY));
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  try {
    return decode(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeLastHomeSearch(state) {
  const encoded = serializeHomeSearch(state);
  if (!encoded) {
    clearLastHomeSearch();
    return;
  }
  trySession((storage) => {
    storage.setItem(HOME_SEARCH_LAST_KEY, encoded);
    return true;
  });
}

export function clearLastHomeSearch() {
  trySession((storage) => {
    storage.removeItem(HOME_SEARCH_LAST_KEY);
    return true;
  });
}

export function notifyHomeSearchHandoff() {
  trySession((storage) => {
    storage.setItem(HOME_SEARCH_HANDOFF_PENDING_KEY, '1');
    return true;
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HOME_SEARCH_HANDOFF_EVENT));
  }
}

/** Persist a Wingman handoff and notify same-tab Home listeners (storage events skip same tab). */
export function writeLastHomeSearchHandoff(state) {
  writeLastHomeSearch(state);
  notifyHomeSearchHandoff();
}

export function consumeHomeSearchHandoffPending() {
  const pending = trySession((storage) => storage.getItem(HOME_SEARCH_HANDOFF_PENDING_KEY));
  if (pending) {
    trySession((storage) => {
      storage.removeItem(HOME_SEARCH_HANDOFF_PENDING_KEY);
      return true;
    });
    return true;
  }
  return false;
}

export function subscribeHomeSearchHandoff(listener) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(HOME_SEARCH_HANDOFF_EVENT, listener);
  return () => {
    window.removeEventListener(HOME_SEARCH_HANDOFF_EVENT, listener);
  };
}
