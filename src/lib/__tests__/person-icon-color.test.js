/** @jest-environment node */

import { personIconColor } from '@/lib/person-icon-color';
import { createTheme } from '@/styles/theme/create-theme';

describe('personIconColor', () => {
  test('returns CSS variable tokens when the theme exposes vars', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

    expect(personIconColor(theme, 'veteran')).toBe(theme.vars.palette.person.veteran);
    expect(personIconColor(theme, 'guardian')).toBe(theme.vars.palette.person.guardian);
    expect(personIconColor(theme, 'veteran')).toMatch(/--mui-palette-person-veteran/);
    expect(personIconColor(theme, 'guardian')).toMatch(/--mui-palette-person-guardian/);
  });

  test('falls back to palette values when vars are absent', () => {
    const theme = {
      palette: {
        mode: 'light',
        person: { veteran: '#4f73c9', guardian: '#c45c5c' },
      },
    };

    expect(personIconColor(theme, 'veteran')).toBe('#4f73c9');
    expect(personIconColor(theme, 'guardian')).toBe('#c45c5c');
  });
});
