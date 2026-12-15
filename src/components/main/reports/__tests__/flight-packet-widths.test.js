/** @jest-environment node */

import { buildColumnWidths } from '@/components/main/reports/flight-packet-layout';

describe('buildColumnWidths', () => {
  test('returns a finite width function when the column list is empty', () => {
    expect(() => buildColumnWidths([])).not.toThrow();

    const widthOf = buildColumnWidths([]);
    expect(Number.isFinite(widthOf('seat'))).toBe(true);
  });
});
