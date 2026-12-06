import { paths } from '@/paths';

/**
 * Home search lives in the `q` query param so Cancel and the browser Back
 * button return to the same URL. Nothing here listens for popstate.
 */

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

export function encodeHomeSearchState(state) {
  if (!state) {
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
  return JSON.stringify(payload);
}

export function decodeHomeSearchState(raw) {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return null;
  }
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

export function homeSearchPath(state) {
  const encoded = encodeHomeSearchState(state);
  if (!encoded) {
    return paths.home;
  }
  return `${paths.home}?q=${encodeURIComponent(encoded)}`;
}
