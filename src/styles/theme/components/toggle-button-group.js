import { controls } from '../controls';

export const MuiToggleButtonGroup = {
  styleOverrides: {
    root: {
      border: '1px solid var(--mui-palette-divider)',
      borderRadius: controls.radius,
      boxShadow: 'none',
      gap: 0,
      padding: 0,
    },
    grouped: { border: 0, margin: 0 },
    firstButton: { borderRadius: controls.radius },
    middleButton: { borderRadius: controls.radius },
    lastButton: { borderRadius: controls.radius },
  },
};
