import { getFlightsSorted } from '@/lib/flights';
import {
  searchInterpretRequestFlightsItemFlightDateMax,
  searchInterpretRequestFlightsItemNameMax,
  searchInterpretRequestFlightsMax,
  searchInterpretRequestQuestionMax,
} from '@/schemas/generated/searchInterpretRequest.zod';

export const ASK_AI_MAX_QUESTION_LENGTH = searchInterpretRequestQuestionMax;

export const ASK_AI_EXAMPLES = [
  'Active Vietnam veterans with no flight assigned that are marines and are from Milwaukee county',
  'Army veterans that flew in 2026 and had an activity of artillery',
];

/**
 * Project cached flights to `{ name, flight_date }` sorted newest-first and capped
 * at the `/search/interpret` contract limit (50) without exposing other record fields.
 */
export function projectFlightsForInterpret(flights = getFlightsSorted()) {
  if (!Array.isArray(flights)) {
    return [];
  }

  return flights
    .filter((entry) => typeof entry?.name === 'string' && entry.name.trim())
    .slice(0, searchInterpretRequestFlightsMax)
    .map((entry) => {
      const projected = {
        name: entry.name.trim().slice(0, searchInterpretRequestFlightsItemNameMax),
      };
      if (typeof entry.flight_date === 'string' && entry.flight_date.trim()) {
        projected.flight_date = entry.flight_date.trim().slice(0, searchInterpretRequestFlightsItemFlightDateMax);
      }
      return projected;
    });
}

/**
 * Build the `POST /search/interpret` request body, omitting `flights` when empty.
 */
export function buildInterpretRequest(question) {
  const body = {
    question: String(question ?? '').trim(),
  };
  const flights = projectFlightsForInterpret();
  if (flights.length > 0) {
    body.flights = flights;
  }
  return body;
}

/**
 * Show the Filter-mode nudge when Ask AI is enabled and the user types a plain-English
 * phrase (5+ words, no `key:value` syntax) without existing filter chips.
 */
export function shouldShowAskAiNudge({ interpretEnabled, mode, text, conditions, types }) {
  if (interpretEnabled !== true || mode !== 'filter') {
    return false;
  }
  if (types?.length || conditions?.length) {
    return false;
  }
  const trimmed = String(text ?? '').trim();
  if (!trimmed || trimmed.includes(':')) {
    return false;
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  return words.length >= 5;
}

/**
 * Map `/search/interpret` HTTP errors to safe, user-facing inline alert content.
 */
export function formatInterpretError(error) {
  const status = error?.status;

  if (status === 400) {
    if (/ssn|social\s*security/i.test(error?.message ?? '')) {
      return {
        message: 'Do not enter Social Security numbers (SSNs) in search questions. Remove any SSN and try again.',
        dropped: [],
        showSwitchToFilter: false,
      };
    }
    return {
      message: 'That question could not be checked. Rephrase it and try again.',
      dropped: [],
      showSwitchToFilter: false,
    };
  }

  if (status === 422) {
    const dropped = Array.isArray(error?.dropped)
      ? error.dropped.filter((item) => item && (item.clause || item.reason))
      : [];
    return {
      message: 'Could not map that question to supported search filters.',
      dropped,
      showSwitchToFilter: true,
    };
  }

  if (status === 429) {
    return {
      message: 'AI search limit reached. Try again shortly or switch to Filter mode.',
      dropped: [],
      showSwitchToFilter: true,
    };
  }

  if (status === 502 || status === 503) {
    return {
      message: 'Ask AI is temporarily unavailable. Try again or switch to Filter mode.',
      dropped: [],
      showSwitchToFilter: true,
    };
  }

  return {
    message: 'Ask AI could not process that question. Try again or switch to Filter mode.',
    dropped: [],
    showSwitchToFilter: true,
  };
}
