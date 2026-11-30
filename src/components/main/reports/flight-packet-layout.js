/**
 * Landscape US Letter content width with default packet margins (paddingHorizontal 28).
 */
export const PACKET_PAGE_PADDING_HORIZONTAL = 28;
export const PACKET_LETTER_LANDSCAPE_WIDTH = 792;

const NARROW = {
  conflict: 28,
  branch: 28,
  seat: 24,
  medLevel: 32,
  tip: 16,
};

const WIDE = {
  veteranLast: 64,
  guardianLast: 64,
  veteranFirst: 50,
  guardianFirst: 50,
};

export function rosterColumnWidth(columnId) {
  const id = String(columnId ?? '');
  if (Object.hasOwn(NARROW, id)) {
    return NARROW[id];
  }
  if (Object.hasOwn(WIDE, id)) {
    return WIDE[id];
  }
  if (id.startsWith('stop_')) {
    return 34;
  }
  if (id === 'warning') {
    return 0;
  }
  return 40;
}

export function cellColumnWidth(columnId) {
  const id = String(columnId ?? '');
  if (id === 'seat') return 28;
  if (id === 'last' || id === 'guardian_last') return 64;
  if (id === 'first' || id === 'guardian_first') return 50;
  if (id === 'cell' || id === 'cellPhone') return 72;
  if (id === 'notes') return 90;
  return 48;
}