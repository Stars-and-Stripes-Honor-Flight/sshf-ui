export const MuiCircularProgress = {
  styleOverrides: {
    root: ({ theme }) => ({
      ...theme.applyStyles('dark', {
        '&.MuiCircularProgress-colorPrimary': {
          color: 'var(--mui-palette-primary-text)',
        },
      }),
    }),
  },
};