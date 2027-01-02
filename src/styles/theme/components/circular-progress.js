export const MuiCircularProgress = {
  styleOverrides: {
    root: ({ theme }) => ({
      ...theme.applyStyles('dark', {
        color: 'var(--mui-palette-primary-text)',
      }),
    }),
  },
};