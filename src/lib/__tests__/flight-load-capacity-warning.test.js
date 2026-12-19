import { shouldWarnFlightLoadCapacity } from '@/lib/flight-load-capacity-warning';

describe('shouldWarnFlightLoadCapacity (#374)', () => {
  test.each([
    [1, 10, false],
    [5, 10, false],
    [6, 10, true],
    [3, 4, true],
    [1, 1, true],
    [2, 1, true],
    [1, 0, true],
    [5, 0, true],
    [10, -3, true],
  ])('load %s with remaining %s => warn=%s', (load, remaining, expected) => {
    expect(shouldWarnFlightLoadCapacity(load, remaining)).toBe(expected);
  });

  test('does not warn for invalid load counts', () => {
    expect(shouldWarnFlightLoadCapacity(0, 20)).toBe(false);
    expect(shouldWarnFlightLoadCapacity(-2, 20)).toBe(false);
    expect(shouldWarnFlightLoadCapacity('abc', 20)).toBe(false);
  });
});