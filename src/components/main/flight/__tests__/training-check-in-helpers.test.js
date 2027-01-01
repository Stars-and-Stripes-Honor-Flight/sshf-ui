/** @jest-environment node */

import {
  SESSION_FILTER_ALL,
  TRAINING_QUICK_FILTERS,
  VALID_TRAINING_TYPES,
  buildSessionFilterOptions,
  buildTrainingCheckInUpdatePayload,
  computeTrainingProgressStats,
  filterTrainingQueueRows,
  initialDrawerFormState,
  normalizeTrainingType,
  patchGuardianInFlightPairs,
  resolveDrawerTrainingType,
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
          training: 'Web',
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
          training: 'Main',
          training_complete: true,
          flight_waiver: true,
          flight_training_see_doc: false,
        },
      ],
    },
    {
      pairId: 'p3',
      people: [
        { type: 'Veteran', id: 'v3', name_first: 'Cal', name_last: 'Vet' },
        {
          type: 'Guardian',
          id: 'g3',
          name_first: 'Legacy',
          name_last: 'Alt',
          training: 'Alt',
          training_complete: false,
        },
      ],
    },
  ];

  test('computeTrainingProgressStats aggregates trained, waivers, and See Medical counts', () => {
    const stats = computeTrainingProgressStats(pairs, new Set(['g2']));
    expect(stats.total).toBe(3);
    expect(stats.trained).toBe(1);
    expect(stats.waivers).toBe(1);
    expect(stats.seeDoc).toBe(1);
    expect(stats.percent).toBe(33);
    expect(stats.chipCounts[TRAINING_QUICK_FILTERS.NOT_TRAINED]).toBe(2);
    expect(stats.chipCounts[TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]).toBe(1);
    expect(stats.checkedInToday).toBe(1);
  });

  test('counts checked-in-today progress flight-wide even when the letter range is narrowed (#219)', () => {
    const stats = computeTrainingProgressStats(pairs, new Set(['g2']), { from: 'A', to: 'A' });
    expect(stats.checkedInToday).toBe(1);
    expect(stats.chipCounts[TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]).toBe(0);
  });

  test('session choice does not filter the guardian queue or progress totals (#350)', () => {
    const allRows = filterTrainingQueueRows(pairs, {
      quickFilter: null,
      checkedInTodayIds: new Set(),
    });
    expect(allRows).toHaveLength(3);

    const sameAsAll = filterTrainingQueueRows(pairs, {
      quickFilter: null,
      checkedInTodayIds: new Set(),
    });
    expect(sameAsAll.map((row) => row.guardian.id).sort()).toEqual(allRows.map((row) => row.guardian.id).sort());

    const stats = computeTrainingProgressStats(pairs, new Set());
    expect(stats.total).toBe(3);
  });

  test('filterTrainingQueueRows filters by quick filter and search', () => {
    const notTrained = filterTrainingQueueRows(pairs, {
      quickFilter: TRAINING_QUICK_FILTERS.NOT_TRAINED,
      checkedInTodayIds: new Set(),
    });
    expect(notTrained).toHaveLength(2);
    expect(notTrained.map((row) => row.guardian.id).sort()).toEqual(['g1', 'g3']);

    const byVeteranName = filterTrainingQueueRows(pairs, {
      search: 'bob',
      quickFilter: null,
      checkedInTodayIds: new Set(),
    });
    expect(byVeteranName).toHaveLength(1);
    expect(byVeteranName[0].guardian.id).toBe('g2');
  });

  test('buildTrainingCheckInUpdatePayload sets flight.waiver and valid flight.training only', () => {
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
    expect(payload.flight.waiver).toBe(true);
    expect(payload.flight_waiver).toBeUndefined();
    expect(payload.name.middle).toBe('Q');

    const legacy = buildTrainingCheckInUpdatePayload({
      middleName: '',
      mobile: '',
      trained: false,
      waiver: false,
      paid: false,
      seeDoc: false,
      trainingType: 'Alt',
      trainingNotes: '',
    });
    expect(legacy.flight.training).toBeUndefined();
  });

  test('normalizeTrainingType strips empty and medical brackets', () => {
    expect(normalizeTrainingType('[]')).toBe('');
    expect(normalizeTrainingType('None []')).toBe('None');
    expect(normalizeTrainingType('Web [A]')).toBe('Web');
    expect(normalizeTrainingType('  Main  ')).toBe('Main');
  });

  test('buildSessionFilterOptions lists All sessions and valid types only', () => {
    const options = buildSessionFilterOptions();
    expect(options[0]).toBe(SESSION_FILTER_ALL);
    expect(options).toEqual([SESSION_FILTER_ALL, ...VALID_TRAINING_TYPES]);
    expect(options).not.toContain('[]');
    expect(options).not.toContain('None []');
  });

  test('session filter treats bracket-suffixed training as normalized type', () => {
    const bracketPairs = [
      {
        pairId: 'pb',
        people: [
          { type: 'Veteran', id: 'v', name_first: 'V', name_last: 'V' },
          { type: 'Guardian', id: 'gb', name_first: 'G', name_last: 'G', training: 'None []' },
        ],
      },
    ];
    const guardian = bracketPairs[0].people.find((p) => p.type === 'Guardian');
    expect(
      filterTrainingQueueRows(bracketPairs, { quickFilter: null, checkedInTodayIds: new Set() })
    ).toHaveLength(1);
    expect(initialDrawerFormState(guardian, SESSION_FILTER_ALL).trainingType).toBe('None');
    expect(initialDrawerFormState(guardian, 'None').trainingType).toBe('None');
  });

  test('initialDrawerFormState maps invalid training to session default or Main', () => {
    expect(initialDrawerFormState({ training: 'Alt' }, SESSION_FILTER_ALL).trainingType).toBe('Main');
    expect(initialDrawerFormState({ training: 'Alt' }, 'Web').trainingType).toBe('Web');
    expect(initialDrawerFormState({ training: 'Make-up' }, SESSION_FILTER_ALL).trainingType).toBe('Make-up');
    expect(resolveDrawerTrainingType({ training: '' }, 'Phone')).toBe('Phone');
    expect(VALID_TRAINING_TYPES).toContain('Make-up');
  });

  test('patchGuardianInFlightPairs updates only the matching guardian', () => {
    const next = patchGuardianInFlightPairs(pairs, 'g1', { training_complete: true });
    const updated = next[0].people.find((p) => p.id === 'g1');
    expect(updated.training_complete).toBe(true);
    expect(next[1].people[1].training_complete).toBe(true);
  });
});