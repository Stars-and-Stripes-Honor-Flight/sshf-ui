/** @jest-environment node */

import { buildBusMismatchFixes } from '../bus-mismatch-fixes';

describe('buildBusMismatchFixes', () => {
  test('assigns the veteran bus unless the veteran has none', () => {
    const fixes = buildBusMismatchFixes([
      {
        pairId: 'pair-1',
        busMismatch: true,
        people: [
          { id: 'vet-1', type: 'Veteran', name_first: 'Vic', name_last: 'Alpha', bus: 'Alpha1' },
          { id: 'grd-1', type: 'Guardian', name_first: 'Gina', name_last: 'Bravo', bus: 'Bravo2' },
        ],
      },
      {
        pairId: 'pair-2',
        busMismatch: true,
        people: [
          { id: 'vet-2', type: 'Veteran', name_first: 'Ned', name_last: 'None', bus: 'None' },
          { id: 'grd-2', type: 'Guardian', name_first: 'Gail', name_last: 'Green', bus: 'Bravo1' },
        ],
      },
      {
        pairId: 'pair-3',
        busMismatch: false,
        people: [
          { id: 'vet-3', type: 'Veteran', name_first: 'Pat', name_last: 'Same', bus: 'Alpha1' },
        ],
      },
    ]);

    expect(fixes).toEqual([
      expect.objectContaining({
        pairId: 'pair-1',
        veteranId: 'vet-1',
        guardianId: 'grd-1',
        newBus: 'Alpha1',
      }),
      expect.objectContaining({
        pairId: 'pair-2',
        veteranId: 'vet-2',
        guardianId: 'grd-2',
        newBus: 'Bravo1',
      }),
    ]);
  });
});
