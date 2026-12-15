/** @jest-environment node */

import { contrastRatio, meetsWcagAa, relativeLuminance } from '@/lib/color-contrast';

describe('color-contrast', () => {
  test('computes relative luminance for white and black', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
  });

  test('computes contrast ratio symmetrically', () => {
    const ratio = contrastRatio('#003e80', '#ffffff');
    expect(ratio).toBeGreaterThan(4.5);
    expect(contrastRatio('#ffffff', '#003e80')).toBeCloseTo(ratio, 5);
    expect(meetsWcagAa(ratio)).toBe(true);
  });
});