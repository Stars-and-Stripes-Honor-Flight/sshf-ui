import { honorFlightBlue } from '@/styles/theme/colors';

/** ~7.4:1 contrast on dark app background `#090a0b`. */
export const ROSTER_DARK_PRIMARY = honorFlightBlue[300];

export function rosterAccessiblePrimaryColor(theme) {
  return theme.palette.primary.text;
}

/**
 * @deprecated New outlined primary buttons should rely on the shared theme styles.
 * @param {import('@mui/material/styles').Theme} theme
 */
export function rosterOutlinedPrimarySx(theme) {
  return {
    color: theme.palette.primary.text,
    '& .MuiButton-startIcon, & .MuiButton-endIcon': { color: 'inherit' },
  };
}
