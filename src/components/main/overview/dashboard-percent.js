/**
 * Percent and label helpers for home dashboard progress bars.
 * percentOf matches the flight seat bar: Math.round((numerator / denominator) * 100),
 * clamped to 0–100. A zero, negative, or non-finite denominator or numerator is 0.
 */

function finiteNonNegative(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function percentOf(numerator, denominator) {
  if (!finiteNonNegative(numerator) || !finiteNonNegative(denominator) || denominator === 0) {
    return 0;
  }
  const raw = Math.round((numerator / denominator) * 100);
  if (raw <= 0) {
    return 0;
  }
  if (raw >= 100) {
    return 100;
  }
  return raw;
}

export function formatCountOf(numerator, denominator) {
  const left = finiteNonNegative(numerator) ? numerator : 0;
  const right = finiteNonNegative(denominator) ? denominator : 0;
  return `${left} of ${right}`;
}