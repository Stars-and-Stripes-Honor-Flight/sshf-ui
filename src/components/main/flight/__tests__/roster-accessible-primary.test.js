/** @jest-environment node */

import { contrastRatio, meetsWcagAa } from '@/lib/color-contrast';
import { ROSTER_DARK_PRIMARY, rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';
import { honorFlightBlue, nevada } from '@/styles/theme/colors';
import { createTheme } from '@/styles/theme/create-theme';

describe('rosterOutlinedPrimarySx dark-mode focus', () => {
  test('uses a visible focus outline on dark roster surfaces', () => {
    const darkTheme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });
    darkTheme.palette.mode = 'dark';

    const sx = rosterOutlinedPrimarySx(darkTheme);
    const outlineColor = sx['&:focus-visible']?.outlineColor;

    expect(outlineColor).toBe(ROSTER_DARK_PRIMARY);
    expect(contrastRatio(honorFlightBlue[600], nevada[900])).toBeLessThan(3);
    expect(meetsWcagAa(contrastRatio(outlineColor, nevada[900]), { largeText: true })).toBe(true);
    expect(meetsWcagAa(contrastRatio(outlineColor, nevada[950]), { largeText: true })).toBe(true);
  });

  test('does not override the light-mode focus outline', () => {
    const lightTheme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });
    lightTheme.palette.mode = 'light';

    expect(rosterOutlinedPrimarySx(lightTheme)).toEqual({});
  });
});
