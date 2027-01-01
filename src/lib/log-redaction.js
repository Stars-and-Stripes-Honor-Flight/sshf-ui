import { logger } from '@/lib/default-logger';

const KNOWN_ERROR_TYPES = new Set([
  'Error',
  'TypeError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'URIError',
  'EvalError',
  'AggregateError',
]);

const DIGEST_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * Allowlisted metadata for boundary logs. Never includes the raw error,
 * message, or stack, which can contain veteran or guardian details.
 * @param {unknown} error
 * @returns {{ type: string, digest?: string }}
 */
export function redactErrorForLog(error) {
  const name = error && typeof error === 'object' ? error.name : undefined;
  const type = typeof name === 'string' && KNOWN_ERROR_TYPES.has(name) ? name : 'Error';
  const digestValue = error && typeof error === 'object' ? error.digest : undefined;
  const metadata = { type };

  if (typeof digestValue === 'string' && DIGEST_PATTERN.test(digestValue)) {
    metadata.digest = digestValue;
  }

  return metadata;
}

/**
 * Log a fixed label plus redacted metadata through the shared logger.
 * @param {string} label
 * @param {unknown} error
 */
export function logRedactedError(label, error) {
  logger.error(label, redactErrorForLog(error));
}
