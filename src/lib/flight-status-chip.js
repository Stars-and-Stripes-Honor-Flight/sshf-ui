/**
 * One flight-status chip map for edit forms and search.
 * `mui` is the Chip `color` on record forms. `bgcolor` / `color` are the
 * search tints (label-on-fill contrast stays above 4.5:1 in both themes).
 */
const FLIGHT_STATUS_CHIPS = {
  Active: { mui: 'success', bgcolor: '#dcfce7', color: '#14532d' },
  Flown: { mui: 'info', bgcolor: '#dbeafe', color: '#1e3a8a' },
  Deceased: { mui: 'error', bgcolor: '#e5e7eb', color: '#1f2937' },
  Removed: { mui: 'error', bgcolor: '#fecaca', color: '#7f1d1d' },
  'Future-Spring': { mui: 'warning', bgcolor: '#99f6e4', color: '#134e4a' },
  'Future-Fall': { mui: 'warning', bgcolor: '#fed7aa', color: '#7c2d12' },
  'Future-PostRestriction': { mui: 'error', bgcolor: '#fecaca', color: '#7f1d1d' },
  Copied: { mui: 'default', bgcolor: '#e5e7eb', color: '#1f2937' },
};

const FALLBACK = { mui: 'default', bgcolor: 'action.selected', color: 'text.primary' };

export function getFlightStatusChipColor(status) {
  return FLIGHT_STATUS_CHIPS[status] ?? FALLBACK;
}
