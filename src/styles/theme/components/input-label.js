const focusedLabelColor = { color: 'var(--mui-palette-primary-text)' };

export const MuiInputLabel = {
  styleOverrides: {
    root: {
      maxWidth: '100%',
      position: 'static',
      transform: 'none',
      '&.MuiFormLabel-colorPrimary.Mui-focused:not(.Mui-error):not(.Mui-disabled)': focusedLabelColor,
    },
  },
};