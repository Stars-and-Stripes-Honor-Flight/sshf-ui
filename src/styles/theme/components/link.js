export const MuiLink = {
  defaultProps: { underline: 'hover' },
  styleOverrides: {
    root: {
      color: 'var(--mui-palette-primary-text)',
      '&.MuiLink-colorInherit': { color: 'inherit' },
      '&.MuiLink-colorSecondary': { color: 'var(--mui-palette-secondary-main)' },
      '&.MuiLink-colorError': { color: 'var(--mui-palette-error-main)' },
      '&.MuiLink-colorInfo': { color: 'var(--mui-palette-info-main)' },
      '&.MuiLink-colorSuccess': { color: 'var(--mui-palette-success-main)' },
      '&.MuiLink-colorWarning': { color: 'var(--mui-palette-warning-main)' },
    },
  },
  variants: [
    {
      props: { color: 'text.secondary' },
      style: { color: 'var(--mui-palette-text-secondary)' },
    },
  ],
};
