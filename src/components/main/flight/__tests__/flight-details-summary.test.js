/** @jest-environment node */

import {
  countFlightSummaryMetrics,
  openCountColor,
  summaryMutedTextColor,
} from '@/components/main/flight/flight-details-summary';
import { chateauGreen, stormGrey } from '@/styles/theme/colors';

function contrastRatio(foreground, background) {
  const linear = (hex, offset) => {
    const channel = Number.parseInt(hex.replace('#', '').slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (hex) => 0.2126 * linear(hex, 0) + 0.7152 * linear(hex, 2) + 0.0722 * linear(hex, 4);
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

describe('countFlightSummaryMetrics', () => {
  test('splits guardians with crew_position into crew per OpenAPI byType', () => {
    const pairs = [
      {
        pairId: 'paired',
        busMismatch: false,
        people: [
          { type: 'Veteran', name_first: 'Vic', name_last: 'One' },
          { type: 'Guardian', name_first: 'Gus', name_last: 'Plain' },
        ],
      },
      {
        pairId: 'crew-paired',
        busMismatch: false,
        people: [
          { type: 'Veteran', name_first: 'Val', name_last: 'Two' },
          { type: 'Guardian', name_first: 'Cara', name_last: 'Crew', crew: { crew_position: 'Tour Lead' } },
        ],
      },
      {
        pairId: 'solo-crew',
        busMismatch: false,
        people: [{ type: 'Guardian', name_first: 'Casey', name_last: 'Solo', crew: { crew_position: 'Medical Team' } }],
      },
    ];

    expect(countFlightSummaryMetrics(pairs)).toEqual({
      veterans: 2,
      guardians: 1,
      crew: 2,
      busMismatches: 0,
      unpaired: 0,
    });
  });

  test('does not count a missing paired guardian as unpaired, and still counts a veteran with no guardian', () => {
    const pairs = [
      {
        pairId: 'missing-paired',
        busMismatch: false,
        missingPairedPerson: true,
        people: [{ type: 'Veteran', name_first: 'Sage', name_last: 'Testerly' }],
      },
      {
        pairId: 'unpaired',
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', name_first: 'Uma', name_last: 'Unpaired' }],
      },
    ];

    expect(countFlightSummaryMetrics(pairs)).toEqual({
      veterans: 2,
      guardians: 0,
      crew: 0,
      busMismatches: 0,
      unpaired: 1,
    });
  });
});

describe('openCountColor', () => {
  test('uses a green that clears 4.5:1 on white when the flight is under capacity', () => {
    const color = openCountColor(57, 274, 'light');
    // chateauGreen[500] is 2.74:1 on white and [600] is 4.05:1. [700] is the lightest step that passes.
    expect(color).toBe(chateauGreen[700]);
    expect(contrastRatio(color, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  test('keeps the lighter green on dark surfaces', () => {
    expect(openCountColor(57, 274, 'dark')).toBe(chateauGreen[500]);
    expect(contrastRatio(chateauGreen[500], '#121517')).toBeGreaterThanOrEqual(4.5);
  });

  test('uses error red only when filled exceeds capacity', () => {
    expect(openCountColor(280, 274)).toBe('var(--mui-palette-error-main)');
    expect(openCountColor(274, 274)).not.toBe('var(--mui-palette-error-main)');
  });
});

describe('summaryMutedTextColor', () => {
  test('darkens muted text on light error and warning tiles just enough to clear 4.5:1', () => {
    expect(summaryMutedTextColor('error', false)).toBe(stormGrey[600]);
    expect(summaryMutedTextColor('warning', false)).toBe(stormGrey[600]);
    // Error wash is alpha(error.main, 0.1) on white (#feeceb). stormGrey[500] is 4.36:1 there.
    expect(contrastRatio(stormGrey[600], '#feeceb')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(stormGrey[500], '#feeceb')).toBeLessThan(4.5);
  });

  test('leaves neutral tiles and dark mode on text.secondary', () => {
    expect(summaryMutedTextColor('neutral', false)).toBe('text.secondary');
    expect(summaryMutedTextColor('error', true)).toBe('text.secondary');
    expect(summaryMutedTextColor('warning', true)).toBe('text.secondary');
  });
});
