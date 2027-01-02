export const MuiFormHelperText = {
  styleOverrides: {
    root: ({ theme }) => ({
      ...theme.applyStyles('light', {
        '&.Mui-error': {
          color: 'var(--mui-palette-error-text)',
        },
      }),
    }),
  },
};