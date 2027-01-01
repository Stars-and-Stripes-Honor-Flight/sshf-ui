import { honorFlightBlue } from '@/styles/theme/colors';

/** ~7.4:1 contrast on dark app background `#090a0b`. */
export const ROSTER_DARK_PRIMARY = honorFlightBlue[300];

export function rosterAccessiblePrimaryColor(theme) {
  return theme.palette.primary.text;
}
