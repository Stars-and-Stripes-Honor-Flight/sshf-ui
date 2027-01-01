/** @jest-environment node */

import { createTheme } from '../create-theme';

describe('dark-mode interactive foregrounds', () => {
  test('links and primary buttons use the primary text token', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue' });
    const buttonOverrides = theme.components.MuiButton.styleOverrides;
    const darkButtonTheme = {
      ...theme,
      palette: { ...theme.palette, mode: 'dark' },
    };
    const outlinedPrimary = buttonOverrides.outlinedPrimary({ theme: darkButtonTheme });
    const foreground = 'var(--mui-palette-primary-text)';
    const linkRoot = theme.components.MuiLink.styleOverrides.root;

    expect(linkRoot({ ownerState: { color: 'primary' }, theme })).toEqual({ color: foreground });
    expect(linkRoot({ ownerState: { color: 'inherit' }, theme })).toEqual({});
    expect(outlinedPrimary.color).toBe(foreground);
    expect(outlinedPrimary['--Button-outlinedBorder']).toBe(foreground);
    expect(buttonOverrides.textPrimary.color).toBe(foreground);
    expect(buttonOverrides.root['&:focus-visible'].outline).toBe(`2px solid ${foreground}`);
  });
});
