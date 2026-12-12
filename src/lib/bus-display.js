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

const BUS_HEX_BY_COLOR = {
  Red: '#C8102E',
  White: '#FFFFFF',
  Blue: '#0032A0',
  Green: '#00843D',
  Gold: '#C5A572',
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

/**
 * @param {string | null | undefined} busCode
 * @returns {{ colorName: string, hex: string } | null}
 */
export function getBusSwatch(busCode) {
  if (!busCode || busCode === 'None') {
    return null;
  }
  const match = /^(Alpha|Bravo)(\d)$/.exec(busCode);
  if (!match) {
    return null;
  }
  const colorName = BUS_COLOR_BY_NUMBER[Number(match[2])];
  if (!colorName) {
    return null;
  }
  return { colorName, hex: BUS_HEX_BY_COLOR[colorName] ?? '#9e9e9e' };
}