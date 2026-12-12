import {
  countFlightSummaryMetrics,
  openCountColor,
} from '@/components/main/flight/flight-details-summary';
import { chateauGreen } from '@/styles/theme/colors';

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
});

describe('openCountColor', () => {
  test('uses green when the flight is under capacity', () => {
    expect(openCountColor(57, 274)).toBe(chateauGreen[500]);
  });

  test('uses error red only when filled exceeds capacity', () => {
    expect(openCountColor(280, 274)).toBe('var(--mui-palette-error-main)');
    expect(openCountColor(274, 274)).not.toBe('var(--mui-palette-error-main)');
  });
});