const focusedLabelColor = { color: 'var(--mui-palette-primary-text)' };

export const MuiFormLabel = {
  styleOverrides: {
    root: ({ theme }) => ({
      color: 'var(--mui-palette-text-primary)',
      fontSize: '0.875rem',
      fontWeight: 500,
      '&.MuiFormLabel-colorPrimary.Mui-focused:not(.Mui-error):not(.Mui-disabled)': focusedLabelColor,
      ...theme.applyStyles('light', {
        '&.Mui-error': {
          color: 'var(--mui-palette-error-text)',
        },
      }),
    }),
  },
};