const FALLBACK = {
  light: {
    noneFill: '#FCE4EC',
    noneText: '#C2185B',
    noneBorder: '#C2185B',
    assignedFill: '#c8e6c9',
    assignedText: '#1b5e20',
    assignedBorder: '#4caf50',
  },
  dark: {
    noneFill: '#4a1c22',
    noneText: '#ffcdd2',
    noneBorder: '#ef9a9a',
    assignedFill: '#1b3d24',
    assignedText: '#a5d6a7',
    assignedBorder: '#81c784',
  },
};

/**
 * Assigned-versus-none bus pill colors from the theme. These are not the
 * Red / White / Blue / Green / Gold names used for bus copy.
 * Prefer CSS variable tokens so class-based dark mode can switch colors.
 * @param {import('@mui/material/styles').Theme} theme
 * @param {boolean} isNone
 */
export function busAssignmentColors(theme, isNone) {
  const mode = theme?.palette?.mode === 'dark' ? 'dark' : 'light';
  const tokens = theme?.vars?.palette?.busAssignment ?? theme?.palette?.busAssignment ?? FALLBACK[mode];
  if (isNone) {
    return {
      fill: tokens.noneFill,
      text: tokens.noneText,
      border: tokens.noneBorder,
    };
  }
  return {
    fill: tokens.assignedFill,
    text: tokens.assignedText,
    border: tokens.assignedBorder,
  };
}
