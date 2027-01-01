/** @jest-environment node */

import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';

import { createTheme } from '../create-theme';

describe('primary contrast compatibility', () => {
  test('keeps the roster outlined sx helper aligned with the theme token', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue' });

    expect(rosterOutlinedPrimarySx(theme)).toEqual({
      color: theme.palette.primary.text,
      '& .MuiButton-startIcon, & .MuiButton-endIcon': { color: 'inherit' },
    });
  });

  test('does not apply the primary text token to inherited links', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue' });
    const root = theme.components.MuiLink.styleOverrides.root;

    expect(root.color).toBe('var(--mui-palette-primary-text)');
    expect(root['&.MuiLink-colorInherit'].color).toBe('inherit');
    expect(root['&.MuiLink-colorSecondary'].color).toBe('var(--mui-palette-secondary-main)');
    expect(theme.components.MuiLink.variants).toContainEqual({
      props: { color: 'text.secondary' },
      style: { color: 'var(--mui-palette-text-secondary)' },
    });
  });
});
