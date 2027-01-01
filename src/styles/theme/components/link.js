export const MuiLink = {
  defaultProps: { underline: 'hover' },
  styleOverrides: {
    root: ({ ownerState }) =>
      ownerState.color === undefined || ownerState.color === 'primary'
        ? { color: 'var(--mui-palette-primary-text)' }
        : {},
  },
};
