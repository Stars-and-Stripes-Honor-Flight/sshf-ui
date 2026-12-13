/** Dark-mode accent for grid text and controls. `primary.light` (#0066ff) is about 3.6:1 on the dark paper. */
export const GRID_DARK_ACCENT = '#93c5fd';

/** Near-black text on the light accent fill. Contrast with GRID_DARK_ACCENT is above 4.5:1. */
export const GRID_DARK_ACCENT_TEXT = '#0b1220';

export function gridLinkColor(theme) {
  return theme.palette.mode === 'dark' ? GRID_DARK_ACCENT : theme.palette.primary.main;
}

/**
 * Link color that stays #93c5fd under the dark color-scheme class.
 * `palette.mode` inside `sx` is the scheme used while styles are built, so
 * `theme.applyStyles` is what actually switches with the class selector.
 */
export function gridLinkSx(theme) {
  return {
    color: theme.palette.primary.main,
    fontWeight: 600,
    textDecoration: 'none',
    ...theme.applyStyles('dark', {
      color: GRID_DARK_ACCENT,
    }),
    '&:hover': { textDecoration: 'underline' },
  };
}
