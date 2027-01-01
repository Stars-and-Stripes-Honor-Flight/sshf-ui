const focusedLabelColor = { color: 'var(--mui-palette-primary-text)' };

export const MuiFormLabel = {
  styleOverrides: {
    root: {
      color: 'var(--mui-palette-text-primary)',
      fontSize: '0.875rem',
      fontWeight: 500,
      '&.MuiFormLabel-colorPrimary.Mui-focused:not(.Mui-error):not(.Mui-disabled)': focusedLabelColor,
    },
  },
};