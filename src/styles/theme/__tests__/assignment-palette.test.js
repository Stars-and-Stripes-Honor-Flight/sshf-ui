/** @jest-environment node */

import { contrastRatio } from '@/lib/color-contrast';

import { colorSchemes } from '../color-schemes';

function scheme(mode) {
  return colorSchemes({ primaryColor: 'honorFlightBlue' })[mode].palette;
}

describe('assignment and person palette tokens', () => {
  test.each(['light', 'dark'])('%s scheme defines bus assignment and person colors', (mode) => {
    const palette = scheme(mode);

    expect(palette.busAssignment.noneFill).toMatch(/^#/);
    expect(palette.busAssignment.noneText).toMatch(/^#/);
    expect(palette.busAssignment.noneBorder).toMatch(/^#/);
    expect(palette.busAssignment.assignedFill).toMatch(/^#/);
    expect(palette.busAssignment.assignedText).toMatch(/^#/);
    expect(palette.busAssignment.assignedBorder).toMatch(/^#/);
    expect(palette.person.veteran).toMatch(/^#/);
    expect(palette.person.guardian).toMatch(/^#/);
  });

  test.each(['light', 'dark'])('%s bus pill text meets WCAG AA on its fill', (mode) => {
    const { busAssignment } = scheme(mode);

    expect(contrastRatio(busAssignment.noneText, busAssignment.noneFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(busAssignment.assignedText, busAssignment.assignedFill)).toBeGreaterThanOrEqual(4.5);
  });

  test.each(['light', 'dark'])('%s person icons meet 3:1 contrast on the level1 tile', (mode) => {
    const palette = scheme(mode);
    const tile = mode === 'light' ? '#f1f1f4' : '#202427';

    expect(contrastRatio(palette.person.veteran, tile)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(palette.person.guardian, tile)).toBeGreaterThanOrEqual(3);
  });
});
