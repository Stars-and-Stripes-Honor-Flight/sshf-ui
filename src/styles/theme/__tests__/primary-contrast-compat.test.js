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

    expect(root({ ownerState: { color: 'inherit' }, theme })).toEqual({});
    expect(root({ ownerState: { color: 'secondary' }, theme })).toEqual({});
  });
});
