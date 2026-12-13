const FIELD_CHANGE_RE = /^changed\s+(.+?)\s+from:\s*(.*?)\s+to:\s*(.*?)(?:\s+by:\s*.+)?$/is;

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

const PAIRING_CHANGE_RE = /^(paired to|unpaired from):\s*(.+?)(?:\s+by:\s*.+)?$/i;

/**
 * @returns {{ action: 'paired' | 'unpaired', partnerName: string } | null}
 */
export function parseActivityPairingChange(change) {
  const text = change == null ? '' : String(change).trim();
  if (!text || isActivityChangeEmpty(text)) {
    return null;
  }
  const match = text.match(PAIRING_CHANGE_RE);
  if (!match) {
    return null;
  }
  const verb = match[1].toLowerCase();
  return {
    action: verb.startsWith('unpaired') ? 'unpaired' : 'paired',
    partnerName: match[2].trim(),
  };
}

export function formatActivityChangeValue(value) {
  const text = value == null ? '' : String(value).trim();
  if (!text || EMPTY_CHANGE_MARKERS.has(text)) {
    return null;
  }
  return text;
}

export function splitActivityChangeAttribution(text) {
  const normalized = text == null ? '' : String(text).trim();
  if (!normalized) {
    return { body: '', byUser: null };
  }
  const byMatch = normalized.match(/^(.*)\sby:\s*(.+)$/is);
  if (byMatch) {
    return { body: byMatch[1].trim(), byUser: byMatch[2].trim() };
  }
  return { body: normalized, byUser: null };
}

/** User-facing pill label (booleans → Yes/No; blank → null for empty chip). */
export function formatActivityChangeDisplayValue(value) {
  const text = value == null ? '' : String(value).trim();
  if (!text || EMPTY_CHANGE_MARKERS.has(text)) {
    return null;
  }
  const lower = text.toLowerCase();
  if (lower === 'true') {
    return 'Yes';
  }
  if (lower === 'false') {
    return 'No';
  }
  return text;
}