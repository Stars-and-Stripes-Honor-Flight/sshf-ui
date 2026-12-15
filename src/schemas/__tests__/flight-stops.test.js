/** @jest-environment node */

import { flightApiSchema, flightSchema } from '@/schemas/flight';

const baseFlight = {
  type: 'Flight',
  name: 'SSHF-Nov2026',
  flight_date: '2026-11-07',
  capacity: 40,
};

function parseStops(stops) {
  return flightSchema.safeParse({ ...baseFlight, stops });
}

describe('flight stops form schema (issue #306)', () => {
  test('allows a flight that omits stops and does not invent lists', () => {
    const result = flightSchema.safeParse(baseFlight);

    expect(result.success).toBe(true);
    expect(result.data.stops).toBeUndefined();
  });

  test('keeps ten labels on each list, including the Nov 7 samples, in order', () => {
    const alpha = ['IAD', 'ANC', 'TBD', 'MARINES', 'L/K/V', '911', "O'Brien", 'A & B', 'St. Louis', '1234567890123456'];
    const bravo = ['FDR/MLK', 'IAD'];
    const result = parseStops({ alpha, bravo });

    expect(result.success).toBe(true);
    expect(result.data.stops).toEqual({ alpha, bravo });
  });

  test('rejects an eleventh label', () => {
    const alpha = Array.from({ length: 11 }, (_, index) => `S${index}`);
    const result = parseStops({ alpha, bravo: [] });

    expect(result.success).toBe(false);
  });

  test('accepts a 16-character label', () => {
    const accepted = parseStops({ alpha: ['1234567890123456'], bravo: [] });

    expect(accepted.success).toBe(true);
    expect(accepted.success ? accepted.data.stops : undefined).toEqual({
      alpha: ['1234567890123456'],
      bravo: [],
    });
  });

  test('rejects a 17-character label', () => {
    expect(parseStops({ alpha: ['12345678901234567'], bravo: [] }).success).toBe(false);
  });

  test('rejects a dollar sign and a blank label', () => {
    expect([
      parseStops({ alpha: ['$'], bravo: [] }).success,
      parseStops({ alpha: ['  $  '], bravo: [] }).success,
      parseStops({ alpha: [''], bravo: [] }).success,
      parseStops({ alpha: ['   '], bravo: [] }).success,
    ]).toEqual([false, false, false, false]);
  });

  test('keeps duplicate labels', () => {
    const result = parseStops({ alpha: ['IAD', 'IAD'], bravo: ['911', '911'] });

    expect(result.success).toBe(true);
    expect(result.data.stops).toEqual({ alpha: ['IAD', 'IAD'], bravo: ['911', '911'] });
  });

  test('trims labels before the length and character checks', () => {
    const result = parseStops({ alpha: ['  IAD  '], bravo: [' ANC '] });

    expect(result.success).toBe(true);
    expect(result.data.stops).toEqual({ alpha: ['IAD'], bravo: ['ANC'] });
  });

  test('requires both alpha and bravo when stops is present', () => {
    expect([
      parseStops({ alpha: ['IAD'] }).success,
      parseStops({ bravo: ['911'] }).success,
    ]).toEqual([false, false]);
  });

  test('keeps empty lists when both are sent', () => {
    const empty = parseStops({ alpha: [], bravo: [] });

    expect(empty.success).toBe(true);
    expect(empty.success ? empty.data.stops : undefined).toEqual({ alpha: [], bravo: [] });
  });

  test('generated Flight schema carries optional stops and is not the form schema', () => {
    const result = flightApiSchema.safeParse({
      ...baseFlight,
      stops: { alpha: ['IAD'], bravo: ['911'] },
    });

    expect(flightSchema).not.toBe(flightApiSchema);
    expect(result.success).toBe(true);
    expect(result.data.stops).toEqual({ alpha: ['IAD'], bravo: ['911'] });
  });
});
