/** @jest-environment node */

import { formatCountOf, percentOf } from '@/components/main/overview/dashboard-percent';

/**
 * percentOf matches the flight seat bar: Math.round((numerator / denominator) * 100),
 * clamped to 0–100. A zero, negative, or non-finite denominator or numerator is 0
 * so a bar never renders NaN or Infinity.
 * formatCountOf is the visible "X of Y" label. It is not clamped.
 */

describe('dashboard percent helper', () => {
  test.each([
    [0, 0, 0],
    [5, 0, 0],
    [0, 10, 0],
    [110, 274, 40],
    [125, 274, 46],
    [15, 274, 5],
    [250, 274, 91],
    [248, 250, 99],
    [102, 110, 93],
    [1, 3, 33],
    [2, 3, 67],
    [20, 10, 100],
    [Number.NaN, 10, 0],
    [10, Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 10, 0],
    [10, Number.POSITIVE_INFINITY, 0],
    [-1, 10, 0],
    [10, -1, 0],
  ])('percentOf(%p, %p) is %p', (numerator, denominator, expected) => {
    expect(percentOf(numerator, denominator)).toBe(expected);
    expect(Number.isFinite(percentOf(numerator, denominator))).toBe(true);
  });

  test.each([
    [0, 0, '0 of 0'],
    [250, 274, '250 of 274'],
    [20, 10, '20 of 10'],
    [Number.NaN, 0, '0 of 0'],
    [undefined, undefined, '0 of 0'],
  ])('formatCountOf(%p, %p) is %p', (numerator, denominator, expected) => {
    expect(formatCountOf(numerator, denominator)).toBe(expected);
    expect(String(formatCountOf(numerator, denominator))).not.toMatch(/NaN|Infinity/);
  });
});
