import { honorFlightBlue } from '@/styles/theme/colors';
import { alpha } from '@mui/material/styles';

/** ~7.4:1 contrast on dark app background `#090a0b`. */
export const ROSTER_DARK_PRIMARY = honorFlightBlue[300];

export function rosterAccessiblePrimaryColor(theme) {
  return theme.palette.mode === 'dark' ? ROSTER_DARK_PRIMARY : theme.palette.primary.main;
}

/**
 * Outlined primary controls that stay readable when `primary.main` is Honor Flight Navy.
 * @param {import('@mui/material/styles').Theme} theme
 * @param {number} [borderAlpha=0.45]
 */
export function rosterOutlinedPrimarySx(theme, borderAlpha = 0.45) {
  if (theme.palette.mode !== 'dark') {
    return {};
  }
  const color = ROSTER_DARK_PRIMARY;
  return {
    color,
    borderColor: alpha(color, borderAlpha),
    '& .MuiButton-startIcon, & .MuiButton-endIcon': {
      color,
    },
    '&:focus-visible': {
      outlineColor: ROSTER_DARK_PRIMARY,
    },
  };
}