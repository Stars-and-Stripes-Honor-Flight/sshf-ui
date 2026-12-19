/**
 * Whether loading veterans should show a confirmation before calling the API.
 * Warns when the load count exceeds half of remaining open seats (including when remaining is 0).
 */
export function shouldWarnFlightLoadCapacity(veteranCount, remainingCapacity) {
  const count = Number(veteranCount);
  if (!Number.isFinite(count) || count < 1) {
    return false;
  }

  const remaining = Math.max(0, Number(remainingCapacity) || 0);
  const halfRemaining = remaining / 2;
  return count > halfRemaining;
}