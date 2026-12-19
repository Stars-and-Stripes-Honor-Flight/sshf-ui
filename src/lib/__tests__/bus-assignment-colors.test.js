/** @jest-environment node */

import { busAssignmentColors } from '@/lib/bus-assignment-colors';
import { createTheme } from '@/styles/theme/create-theme';

describe('busAssignmentColors', () => {
  test('returns CSS variable tokens when the theme exposes vars', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });
    const assigned = busAssignmentColors(theme, false);
    const none = busAssignmentColors(theme, true);

    expect(assigned.fill).toBe(theme.vars.palette.busAssignment.assignedFill);
    expect(assigned.text).toBe(theme.vars.palette.busAssignment.assignedText);
    expect(assigned.border).toBe(theme.vars.palette.busAssignment.assignedBorder);
    expect(none.fill).toBe(theme.vars.palette.busAssignment.noneFill);
    expect(assigned.fill).toMatch(/--mui-palette-busAssignment-assignedFill/);
    expect(none.fill).toMatch(/--mui-palette-busAssignment-noneFill/);
  });

  test('falls back to palette values when vars are absent', () => {
    const theme = {
      palette: {
        mode: 'light',
        busAssignment: {
          noneFill: '#FCE4EC',
          noneText: '#C2185B',
          noneBorder: '#C2185B',
          assignedFill: '#c8e6c9',
          assignedText: '#1b5e20',
          assignedBorder: '#4caf50',
        },
      },
    };

    expect(busAssignmentColors(theme, false).fill).toBe('#c8e6c9');
    expect(busAssignmentColors(theme, true).text).toBe('#C2185B');
  });
});
