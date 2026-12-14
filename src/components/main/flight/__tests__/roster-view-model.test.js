import { renderHook } from '@testing-library/react';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import {
  buildRosterPairFilters,
  deriveRosterView,
  getRosterBusOptions,
} from '@/components/main/flight/roster-view-model';
import { useRosterViewModel } from '@/hooks/use-roster-view-model';

function person(type, overrides = {}) {
  return {
    type,
    id: `${type}-1`,
    name_first: type === 'Veteran' ? 'Ada' : 'Gus',
    name_last: 'Example',
    bus: 'Alpha4',
    confirmed: true,
    medical_form: true,
    medical_level: 'Level 1',
    training_complete: true,
    training: 'Main',
    nofly: false,
    mail_call_received: true,
    assigned_to: 'Sam',
    ...overrides,
  };
}

function pair(id, people, extra = {}) {
  return {
    pairId: id,
    busMismatch: false,
    missingPairedPerson: false,
    people,
    ...extra,
  };
}

const pairs = [
  pair('ada', [person('Veteran', { id: 'vet-ada', name_last: 'Alpha' }), person('Guardian', { id: 'grd-ada' })]),
  pair(
    'bea',
    [
      person('Veteran', { id: 'vet-bea', name_first: 'Bea', name_last: 'Zed', bus: 'Bravo1' }),
      person('Guardian', { id: 'grd-bea', bus: 'None', training: 'Web' }),
    ],
    { busMismatch: true }
  ),
];

const trainingTypes = [];

function controls(overrides = {}) {
  return {
    nameFilter: '',
    statusFilter: 'all',
    busFilter: 'all',
    crewFilter: 'all',
    planeFilter: 'all',
    assignedCallerFilter: 'all',
    noGuardianOnly: false,
    activityPreset: ACTIVITY_PRESETS.OPS,
    trainingTypeFilter: trainingTypes,
    missingMailOnly: false,
    issueTypeFilter: 'all',
    sortBy: 'name',
    ...overrides,
  };
}

describe('roster view derivation', () => {
  test('collects sorted bus options and drops None and blank buses', () => {
    expect(getRosterBusOptions(pairs)).toEqual(['Alpha4', 'Bravo1']);
    expect(
      getRosterBusOptions([
        pair('blank', [person('Veteran', { bus: '' }), person('Guardian', { bus: null })]),
        pair('none', [person('Veteran', { bus: 'None' })]),
        pair('dup', [person('Veteran', { bus: 'Alpha1' }), person('Guardian', { bus: 'Alpha1' })]),
      ])
    ).toEqual(['Alpha1']);
  });

  test('applies training and mail filters only in those views', () => {
    expect(
      buildRosterPairFilters(
        controls({
          activityPreset: ACTIVITY_PRESETS.OPS,
          trainingTypeFilter: ['Web'],
          missingMailOnly: true,
          nameFilter: 'ada',
        })
      )
    ).toMatchObject({
      nameFilter: 'ada',
      trainingTypeFilter: [],
      missingMailOnly: false,
    });

    expect(
      buildRosterPairFilters(
        controls({
          activityPreset: ACTIVITY_PRESETS.TRAINING,
          trainingTypeFilter: ['Web'],
          missingMailOnly: true,
        })
      ).trainingTypeFilter
    ).toEqual(['Web']);

    expect(
      buildRosterPairFilters(
        controls({
          activityPreset: ACTIVITY_PRESETS.MAIL_CALL,
          missingMailOnly: true,
        })
      ).missingMailOnly
    ).toBe(true);
  });

  test('filters and sorts pairs from the same inputs the roster section uses', () => {
    const view = deriveRosterView(pairs, controls({ nameFilter: 'zed', sortBy: 'name' }));

    expect(view.filteredPairs.map((item) => item.pairId)).toEqual(['bea']);
    expect(view.sortedPairs.map((item) => item.pairId)).toEqual(['bea']);
    expect(view.busOptions).toEqual(['Alpha4', 'Bravo1']);
    expect(view.callers).toEqual(['Sam']);
    expect(view.trainingTypeOptions).toEqual(expect.arrayContaining(['Main', 'Web']));
    expect(view.statusCounts).toEqual({ issuesCount: 1, allCount: 2 });
  });
});

describe('useRosterViewModel', () => {
  test('keeps pair-only derivations when a filter or sort changes', () => {
    const base = controls();
    const { result, rerender } = renderHook(({ next }) => useRosterViewModel(pairs, next), {
      initialProps: { next: base },
    });
    const first = result.current;

    rerender({ next: { ...base } });

    expect(result.current.filteredPairs).toBe(first.filteredPairs);
    expect(result.current.sortedPairs).toBe(first.sortedPairs);
    expect(result.current.busOptions).toBe(first.busOptions);
    expect(result.current.callers).toBe(first.callers);
    expect(result.current.trainingTypeOptions).toBe(first.trainingTypeOptions);
    expect(result.current.statusCounts).toBe(first.statusCounts);

    rerender({ next: { ...base, nameFilter: 'zed' } });

    expect(result.current.filteredPairs.map((item) => item.pairId)).toEqual(['bea']);
    expect(result.current.filteredPairs).not.toBe(first.filteredPairs);
    expect(result.current.sortedPairs).not.toBe(first.sortedPairs);
    expect(result.current.busOptions).toBe(first.busOptions);
    expect(result.current.callers).toBe(first.callers);
    expect(result.current.trainingTypeOptions).toBe(first.trainingTypeOptions);
    expect(result.current.statusCounts).toBe(first.statusCounts);

    const filtered = result.current.filteredPairs;
    rerender({ next: { ...base, nameFilter: 'zed', sortBy: 'bus' } });

    expect(result.current.filteredPairs).toBe(filtered);
    expect(result.current.sortedPairs).not.toBe(result.current.filteredPairs);
    expect(result.current.busOptions).toBe(first.busOptions);
  });
});
