/**
 * Display labels for bus assignment codes (see AGENTS.md domain bus colors).
 */

const BUS_COLOR_BY_NUMBER = {
  1: 'Red',
  2: 'White',
  3: 'Blue',
  4: 'Green',
  5: 'Gold',
};

/**
 * @param {string | null | undefined} busCode e.g. Alpha4
 * @returns {string} e.g. Alpha Green
 */
export function formatBusDisplay(busCode) {
  if (!busCode || busCode === 'None') {
    return 'None';
  }

  const match = /^(Alpha|Bravo)(\d)$/.exec(busCode);
  if (!match) {
    return busCode;
  }

  const color = BUS_COLOR_BY_NUMBER[Number(match[2])];
  return color ? `${match[1]} ${color}` : busCode;
}