/** @jest-environment node */

import { veteranSchema } from '@/schemas/veteran';
import { getMobilityLevelColor } from '@/constants/mobility-levels';

describe('veteran mobility levels', () => {
  test.each(['', '1', '2', '3', '3.5', '4'])('accepts level %p', (level) => {
    expect(veteranSchema.shape.medical.shape.level.safeParse(level).success).toBe(true);
    expect(veteranSchema.shape.medical.shape.alt_level.safeParse(level).success).toBe(true);
  });

  test.each(['1.1', '2.5', '4.1', '5', 'A'])('rejects invalid level %p', (level) => {
    expect(veteranSchema.shape.medical.shape.level.safeParse(level).success).toBe(false);
    expect(veteranSchema.shape.medical.shape.alt_level.safeParse(level).success).toBe(false);
  });

  test.each([
    ['1', 'success'],
    ['2', 'warning'],
    ['3', 'warning'],
    ['3.5', 'error'],
    ['4', 'error'],
    ['', 'default'],
  ])('uses the selector color for level %p', (level, color) => {
    expect(getMobilityLevelColor(level)).toBe(color);
  });
});
