/**
 * Shared control sizes. Components read these from `theme.controls`.
 * CSS variables are published by `MuiCssBaseline` so styles can use
 * `var(--Control-height)` and pick up the mobile height without a second copy.
 *
 * Page-header and dialog buttons stay on Button `sizeMedium` (desktop height
 * at every breakpoint). Toolbar controls use the responsive height.
 */
export const controls = {
  height: '40px',
  heightMobile: '44px',
  /** Stacked label + optional action row at xs (twice desktop control height). */
  labelActionRowMinHeightXs: '80px',
  heightCompact: '36px',
  fontSize: '0.875rem',
  fontWeight: 500,
  fontWeightSelected: 600,
  paddingInline: '15px',
  radius: '8px',
  minTouchTarget: '44px',
};

export const controlCssVariables = {
  '--Control-height': controls.heightMobile,
  '--Control-height-compact': controls.heightCompact,
  '--Control-fontSize': controls.fontSize,
  '--Control-fontWeight': String(controls.fontWeight),
  '--Control-fontWeightSelected': String(controls.fontWeightSelected),
  '--Control-paddingInline': controls.paddingInline,
  '--Control-radius': controls.radius,
};

export const MuiCssBaseline = {
  styleOverrides: {
    html: {
      ...controlCssVariables,
      '@media (min-width: 900px)': {
        '--Control-height': controls.height,
      },
    },
  },
};
