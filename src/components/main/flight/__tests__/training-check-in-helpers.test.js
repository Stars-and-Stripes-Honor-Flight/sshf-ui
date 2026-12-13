import {
  TRAINING_QUICK_FILTERS,
  buildTrainingCheckInUpdatePayload,
  computeTrainingProgressStats,
  filterTrainingQueueRows,
  patchGuardianInFlightPairs,
} from '../training-check-in-helpers';

describe('training-check-in-helpers', () => {
  const pairs = [
    {
      pairId: 'p1',
      people: [
        { type: 'Veteran', id: 'v1', name_first: 'Ada', name_last: 'Vet' },
        {
          type: 'Guardian',
          id: 'g1',
          name_first: 'Gus',
          name_last: 'Guard',
          phone_mbl: '555-111-2222',
          training_complete: false,
          flight_waiver: false,
          flight_training_see_doc: true,
        },
      ],
    },
    {
      pairId: 'p2',
      people: [
        { type: 'Veteran', id: 'v2', name_first: 'Bob', name_last: 'Vet' },
        {
          type: 'Guardian',
          id: 'g2',
          name_first: 'Pat',
          name_last: 'Done',
          training_complete: true,
          flight_waiver: true,
          flight_training_see_doc: false,
        },
      ],
    },
  ];

  test('computeTrainingProgressStats aggregates trained, waivers, and See Doc', () => {
    const stats = computeTrainingProgressStats(pairs, new Set(['g2']));
    expect(stats.total).toBe(2);
    expect(stats.trained).toBe(1);
    expect(stats.waivers).toBe(1);
    expect(stats.seeDoc).toBe(1);
    expect(stats.percent).toBe(50);
    expect(stats.chipCounts[TRAINING_QUICK_FILTERS.NOT_TRAINED]).toBe(1);
    expect(stats.chipCounts[TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]).toBe(1);
  });

  test('filterTrainingQueueRows filters by quick filter and search', () => {
    const notTrained = filterTrainingQueueRows(pairs, {
      quickFilter: TRAINING_QUICK_FILTERS.NOT_TRAINED,
      checkedInTodayIds: new Set(),
    });
    expect(notTrained).toHaveLength(1);
    expect(notTrained[0].guardian.id).toBe('g1');

    const byVeteranName = filterTrainingQueueRows(pairs, {
      search: 'bob',
      quickFilter: null,
      checkedInTodayIds: new Set(),
    });
    expect(byVeteranName).toHaveLength(1);
    expect(byVeteranName[0].guardian.id).toBe('g2');
  });

  test('buildTrainingCheckInUpdatePayload batches flight fields', () => {
    const payload = buildTrainingCheckInUpdatePayload({
      middleName: 'Q',
      mobile: '5551112222',
      trained: true,
      waiver: true,
      paid: false,
      seeDoc: true,
      trainingType: 'Main',
      trainingNotes: 'All set',
    });
    expect(payload.flight.training_complete).toBe(true);
    expect(payload.flight.training).toBe('Main');
    expect(payload.flight.training_notes).toBe('All set');
    expect(payload.flight.paid).toBe(false);
    expect(payload.flight.training_see_doc).toBe(true);
    expect(payload.flight_waiver).toBe(true);
    expect(payload.name.middle).toBe('Q');
  });

  test('patchGuardianInFlightPairs updates only the matching guardian', () => {
    const next = patchGuardianInFlightPairs(pairs, 'g1', { training_complete: true });
    const updated = next[0].people.find((p) => p.id === 'g1');
    expect(updated.training_complete).toBe(true);
    expect(next[1].people[1].training_complete).toBe(true);
  });
});