/**
 * Landscape US Letter content width with default packet margins (paddingHorizontal 28).
 */
export const PACKET_PAGE_PADDING_HORIZONTAL = 28;
export const PACKET_LETTER_LANDSCAPE_WIDTH = 792;

export const PACKET_CONTENT_WIDTH =
  PACKET_LETTER_LANDSCAPE_WIDTH - PACKET_PAGE_PADDING_HORIZONTAL * 2;

const ROSTER_BASE_WEIGHT = {
  conflict: 28,
  branch: 28,
  seat: 24,
  medLevel: 34,
  veteranLast: 64,
  guardianLast: 64,
  veteranFirst: 52,
  guardianFirst: 52,
  tip: 16,
  stop: 34,
};

const CELL_BASE_WEIGHT = {
  seat: 28,
  last: 64,
  guardian_last: 64,
  first: 52,
  guardian_first: 52,
  cell: 72,
  cellPhone: 72,
  notes: 90,
};

function weightForRosterColumn(columnId) {
  const id = String(columnId ?? '');
  if (id.startsWith('stop_')) {
    return ROSTER_BASE_WEIGHT.stop;
  }
  return ROSTER_BASE_WEIGHT[id] ?? 40;
}

function weightForCellColumn(columnId) {
  return CELL_BASE_WEIGHT[String(columnId ?? '')] ?? 48;
}

/**
 * Integer column widths that sum exactly to PACKET_CONTENT_WIDTH.
 */
export function buildColumnWidths(columns, weightFn = weightForRosterColumn) {
  const ids = columns.map((column) => column.id);
  const floats = ids.map((id) => weightFn(id));
  const totalWeight = floats.reduce((sum, value) => sum + value, 0);
  const scaled = floats.map((weight) => (weight / totalWeight) * PACKET_CONTENT_WIDTH);
  const widths = scaled.map((value) => Math.floor(value));
  let remainder = PACKET_CONTENT_WIDTH - widths.reduce((sum, value) => sum + value, 0);
  const fractional = scaled.map((value, index) => ({ index, frac: value - Math.floor(value) }));
  fractional.sort((left, right) => right.frac - left.frac);
  for (let index = 0; remainder > 0; index += 1) {
    const target = fractional[index % fractional.length].index;
    widths[target] += 1;
    remainder -= 1;
  }
  const map = new Map();
  ids.forEach((id, index) => map.set(id, widths[index]));
  return (columnId) => map.get(columnId) ?? 40;
}

/** @deprecated Use buildColumnWidths(columns) for roster tables. */
export function rosterColumnWidth(columnId) {
  return weightForRosterColumn(columnId);
}

/** @deprecated Use buildColumnWidths(columns, weightForCellColumn) for cell tables. */
export function cellColumnWidth(columnId) {
  return weightForCellColumn(columnId);
}