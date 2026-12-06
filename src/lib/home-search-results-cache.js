/**
 * The latest home-search results page, kept in sessionStorage only.
 * One entry: a new search overwrites it. The key is the serialized last
 * search, including page position. Never written to localStorage
 * (results can contain PII and medical data).
 */

export const HOME_SEARCH_RESULTS_CACHE_KEY = 'sshf-home-search-results';

function readRaw() {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return sessionStorage.getItem(HOME_SEARCH_RESULTS_CACHE_KEY);
  } catch {
    return null;
  }
}

function trailFromStorage(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return [undefined];
  }
  return value.map((entry) => (typeof entry === 'string' && entry ? entry : undefined));
}

export function readHomeSearchResults(key) {
  if (!key || typeof key !== 'string') {
    return null;
  }
  const raw = readRaw();
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.key !== key) {
      return null;
    }
    if (!Array.isArray(parsed.rows)) {
      return null;
    }
    const trail = trailFromStorage(parsed.trail);
    let index = Number.isInteger(parsed.index) ? parsed.index : 0;
    if (index < 0 || index >= trail.length) {
      index = 0;
    }
    return {
      rows: parsed.rows,
      trail,
      index,
      responseBookmark: typeof parsed.responseBookmark === 'string' ? parsed.responseBookmark : null,
    };
  } catch {
    return null;
  }
}

export function writeHomeSearchResults(key, page) {
  if (typeof window === 'undefined') {
    return;
  }
  if (!key || typeof key !== 'string' || !page || !Array.isArray(page.rows)) {
    return;
  }
  const trail = Array.isArray(page.trail) && page.trail.length ? page.trail : [undefined];
  try {
    sessionStorage.setItem(
      HOME_SEARCH_RESULTS_CACHE_KEY,
      JSON.stringify({
        key,
        rows: page.rows,
        trail: trail.map((entry) => entry ?? null),
        index: page.index ?? 0,
        responseBookmark: page.responseBookmark ?? null,
      })
    );
  } catch {
    // sessionStorage missing, full, or blocked. The search itself still stands.
  }
}

export function clearHomeSearchResults() {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    sessionStorage.removeItem(HOME_SEARCH_RESULTS_CACHE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
