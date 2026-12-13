const FIELD_CHANGE_RE = /^changed\s+(.+?)\s+from:\s*(.*?)\s+to:\s*(.*)$/is;

const EMPTY_CHANGE_MARKERS = new Set(['', '—', '-', '–']);

export function isActivityChangeEmpty(change) {
  const value = change == null ? '' : String(change).trim();
  return EMPTY_CHANGE_MARKERS.has(value);
}

/**
 * @param {string} viewType Activity list filter (`modified`, `added`, …).
 */
export function activityChangeFallbackLabel(viewType) {
  const labels = {
    modified: 'Record modified',
    added: 'Application added',
    call: 'Call record updated',
    flight: 'Flight record updated',
    pairing: 'Pairing updated',
  };
  return labels[viewType] || 'Activity recorded';
}

/**
 * @returns {{ field: string, from: string, to: string } | null}
 */
export function parseActivityFieldChange(change) {
  const text = change == null ? '' : String(change).trim();
  if (!text || isActivityChangeEmpty(text)) {
    return null;
  }
  const match = text.match(FIELD_CHANGE_RE);
  if (!match) {
    return null;
  }
  return {
    field: match[1].trim(),
    from: match[2].trim(),
    to: match[3].trim(),
  };
}

export function formatActivityChangeValue(value) {
  const text = value == null ? '' : String(value).trim();
  if (!text || EMPTY_CHANGE_MARKERS.has(text)) {
    return null;
  }
  return text;
}