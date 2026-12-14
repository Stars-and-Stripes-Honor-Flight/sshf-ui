import { controls } from '../controls';

export const MuiToggleButton = {
  defaultProps: { disableRipple: true },
  styleOverrides: {
    root: {
      color: 'var(--mui-palette-text-primary)',
      fontSize: `var(--Control-fontSize, ${controls.fontSize})`,
      fontWeight: `var(--Control-fontWeight, ${controls.fontWeight})`,
      lineHeight: 1.25,
      minHeight: `var(--Control-height, ${controls.height})`,
      padding: `0 var(--Control-paddingInline, ${controls.paddingInline})`,
      textTransform: 'none',
      '&.Mui-selected': {
        fontWeight: `var(--Control-fontWeightSelected, ${controls.fontWeightSelected})`,
      },
    },
  },
};
