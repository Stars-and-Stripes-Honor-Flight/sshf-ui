import { alpha } from '@mui/material/styles';

import {
  california,
  honorFlightBlue,
  kepple,
  nevada,
  redOrange,
  shakespeare,
  stormGrey,
} from '@/styles/theme/colors';
import { ROSTER_DARK_PRIMARY, rosterAccessiblePrimaryColor } from '@/components/main/flight/roster-accessible-primary';

/** Documented surfaces for contrast contract tests (see roster-accessible-chips.test.js). */
export const ROSTER_CHIP_SURFACES = {
  light: '#ffffff',
  dark: nevada[900],
};

/**
 * Semantic outlined chip colors that meet WCAG AA on roster surfaces.
 * @param {import('@mui/material/styles').Theme} theme
 * @param {'warning' | 'info' | 'success' | 'error'} color
 */
export function rosterOutlinedSemanticChipSx(theme, color) {
  const isDark = theme.palette.mode === 'dark';
  const palette = theme.palette[color];
  // Light error.dark (#de3024) is about 4.05:1 on the chip fill; redOrange[700] clears 4.5:1.
  const stroke = color === 'error' && !isDark ? redOrange[700] : isDark ? palette.light : palette.dark;
  return {
    color: stroke,
    borderColor: alpha(stroke, isDark ? 0.65 : 0.55),
    bgcolor: alpha(palette.main, isDark ? 0.18 : 0.1),
    fontWeight: 600,
  };
}

/**
 * Flight Details tab count pill (Roster pair count, bus mismatch count).
 * @param {import('@mui/material/styles').Theme} theme
 * @param {'neutral' | 'warning'} tone
 */
export function rosterTabCountPillSx(theme, tone = 'neutral') {
  const isDark = theme.palette.mode === 'dark';
  if (tone === 'warning') {
    return {
      bgcolor: alpha(theme.palette.warning.main, isDark ? 0.22 : 0.14),
      color: isDark ? theme.palette.warning.light : theme.palette.warning.dark,
      borderColor: alpha(theme.palette.warning.dark, isDark ? 0.5 : 0.35),
    };
  }
  return {
    bgcolor: isDark ? alpha(theme.palette.neutral[700], 0.65) : alpha(theme.palette.primary.main, 0.08),
    color: isDark ? stormGrey[100] : stormGrey[900],
    borderColor: isDark ? 'divider' : alpha(honorFlightBlue[600], 0.22),
  };
}

/**
 * Training check-in filter chips with counts (outlined, inactive).
 * @param {import('@mui/material/styles').Theme} theme
 */
export function rosterTrainingFilterChipSx(theme) {
  const isDark = theme.palette.mode === 'dark';
  return {
    color: isDark ? stormGrey[100] : stormGrey[900],
    borderColor: 'divider',
    bgcolor: isDark ? alpha(nevada[800], 0.55) : 'background.paper',
    fontWeight: 600,
  };
}

/** @param {import('@mui/material/styles').Theme} theme */
export function rosterTrainingFilterChipSelectedSx(theme) {
  return {
    fontWeight: 700,
  };
}

/**
 * Guardian name in the training queue list.
 * @param {import('@mui/material/styles').Theme} theme
 * @param {boolean} selected
 */
export function rosterTrainingQueueNameColor(theme, selected) {
  if (selected) {
    return theme.palette.mode === 'dark' ? stormGrey[50] : stormGrey[900];
  }
  return rosterAccessiblePrimaryColor(theme);
}

/**
 * Filled flight status chips (e.g. Active) on the page header.
 * @param {import('@mui/material/styles').Theme} theme
 * @param {'success' | 'info'} color
 */
export function rosterFilledStatusChipSx(theme, color) {
  const isDark = theme.palette.mode === 'dark';
  const palette = theme.palette[color];
  if (isDark) {
    return {
      bgcolor: alpha(palette.main, 0.22),
      color: color === 'success' ? kepple[200] : shakespeare[200],
      border: 1,
      borderColor: alpha(palette.light, 0.45),
    };
  }
  const fill = color === 'success' ? kepple[700] : shakespeare[700];
  return {
    bgcolor: fill,
    color: '#ffffff',
  };
}

/** Exported token hex pairs for unit tests (foreground on surface). */
export const ROSTER_CHIP_CONTRAST_CONTRACT = {
  light: {
    needsTraining: { fg: california[700], bg: ROSTER_CHIP_SURFACES.light },
    seeMedical: { fg: shakespeare[700], bg: ROSTER_CHIP_SURFACES.light },
    okOutlined: { fg: kepple[700], bg: ROSTER_CHIP_SURFACES.light },
    tabCountNeutral: { fg: stormGrey[900], bg: compositeReferenceLightTabPill() },
    trainingQueueSelectedName: { fg: stormGrey[900], bg: compositeReferenceLightSelectedRow() },
    activeStatusFilled: { fg: '#ffffff', bg: kepple[700] },
    completedStatusFilled: { fg: '#ffffff', bg: shakespeare[700] },
  },
  dark: {
    needsTraining: { fg: california[200], bg: ROSTER_CHIP_SURFACES.dark },
    seeMedical: { fg: shakespeare[200], bg: ROSTER_CHIP_SURFACES.dark },
    okOutlined: { fg: kepple[200], bg: ROSTER_CHIP_SURFACES.dark },
    tabCountNeutral: { fg: stormGrey[100], bg: nevada[800] },
    trainingQueueSelectedName: { fg: stormGrey[50], bg: compositeReferenceDarkSelectedRow() },
    trainingQueueLinkName: { fg: ROSTER_DARK_PRIMARY, bg: ROSTER_CHIP_SURFACES.dark },
    activeStatusFilled: { fg: kepple[200], bg: ROSTER_CHIP_SURFACES.dark },
    completedStatusFilled: { fg: shakespeare[200], bg: ROSTER_CHIP_SURFACES.dark },
  },
};

function compositeReferenceLightTabPill() {
  return honorFlightBlue[50];
}

function compositeReferenceLightSelectedRow() {
  return stormGrey[100];
}

function compositeReferenceDarkSelectedRow() {
  return '#1a1f22';
}