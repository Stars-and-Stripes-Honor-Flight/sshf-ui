/** @jest-environment node */

import { lastNameLetter } from '../guardian-list-range';
import {
  computeTrainingProgressStats,
  filterTrainingQueueRows,
  listTrainingGuardianRows,
  TRAINING_QUICK_FILTERS,
} from '../training-check-in-helpers';

function guardian(overrides) {
  return {
    type: 'Guardian',
    training_complete: false,
    flight_waiver: false,
    flight_training_see_doc: false,
    ...overrides,
  };
}

function veteran(overrides) {
  return { type: 'Veteran', ...overrides };
}

function pair(pairId, people) {
  return { pairId, people };
}

function ids(rows) {
  return rows.map((row) => row.guardian.id);
}

function compareExpectedGuardianNames(left, right) {
  const leftBlank = !(left.name_last ?? '').trim();
  const rightBlank = !(right.name_last ?? '').trim();
  if (leftBlank !== rightBlank) {
    return leftBlank ? 1 : -1;
  }

  const byLast = (left.name_last ?? '').localeCompare(right.name_last ?? '', 'en', { sensitivity: 'base' });
  if (byLast !== 0) {
    return byLast;
  }

  const byFirst = (left.name_first ?? '').localeCompare(right.name_first ?? '', 'en', { sensitivity: 'base' });
  if (byFirst !== 0) {
    return byFirst;
  }

  return String(left.id ?? '').localeCompare(String(right.id ?? ''));
}

const unsortedPairs = [
  pair('p-z', [
    veteran({ id: 'v-z', name_first: 'Val', name_last: 'Zulu' }),
    guardian({ id: 'g-zulu', name_first: 'Zoe', name_last: 'Zulu' }),
  ]),
  pair('p-able', [
    veteran({ id: 'v-a', name_first: 'Val', name_last: 'Able' }),
    guardian({ id: 'g-able-amy', name_first: 'amy', name_last: 'able' }),
  ]),
  pair('p-baker', [
    veteran({ id: 'v-b', name_first: 'Val', name_last: 'Baker' }),
    guardian({ id: 'g-baker', name_first: 'Blair', name_last: 'Baker' }),
  ]),
  pair('p-able-bob', [
    veteran({ id: 'v-ab', name_first: 'Val', name_last: 'Able' }),
    guardian({ id: 'g-able-bob', name_first: 'Bob', name_last: 'Able' }),
  ]),
  pair('p-blank', [
    veteran({ id: 'v-blank', name_first: 'Val', name_last: 'Blank' }),
    guardian({ id: 'g-blank', name_first: 'Pat', name_last: '  ' }),
  ]),
  pair('p-accent', [
    veteran({ id: 'v-acc', name_first: 'Val', name_last: 'Alvarez' }),
    guardian({ id: 'g-alvarez', name_first: 'Ana', name_last: 'Álvarez' }),
  ]),
];

const rangePairs = [
  pair('p-adams', [
    veteran({ id: 'v-adams', name_first: 'Val', name_last: 'Zimm' }),
    guardian({ id: 'g-adams', name_first: 'Ann', name_last: 'Adams' }),
  ]),
  pair('p-moss', [
    veteran({ id: 'v-moss', name_first: 'Val', name_last: 'Able' }),
    guardian({ id: 'g-moss', name_first: 'Mary', name_last: 'Moss' }),
  ]),
  pair('p-baker', [
    veteran({ id: 'v-baker', name_first: 'Val', name_last: 'Baker' }),
    guardian({ id: 'g-baker', name_first: 'Blair', name_last: 'Baker' }),
  ]),
  pair('p-ng', [
    veteran({ id: 'v-ng', name_first: 'Val', name_last: 'Ng' }),
    guardian({ id: 'g-ng', name_first: 'Ned', name_last: 'Ng' }),
  ]),
  pair('p-zulu', [
    veteran({ id: 'v-zulu', name_first: 'Val', name_last: 'Zulu' }),
    guardian({ id: 'g-zulu', name_first: 'Zoe', name_last: 'Zulu' }),
  ]),
  pair('p-accent', [
    veteran({ id: 'v-acc', name_first: 'Val', name_last: 'Other' }),
    guardian({ id: 'g-alvarez', name_first: 'Ana', name_last: 'Álvarez' }),
  ]),
  pair('p-apostrophe', [
    veteran({ id: 'v-ap', name_first: 'Val', name_last: 'Other' }),
    guardian({ id: 'g-brien', name_first: 'Pat', name_last: "'Brien" }),
  ]),
  pair('p-blank', [
    veteran({ id: 'v-blank', name_first: 'Val', name_last: 'Other' }),
    guardian({ id: 'g-blank', name_first: 'Quinn', name_last: '' }),
  ]),
  pair('p-unlettered', [
    veteran({ id: 'v-ost', name_first: 'Val', name_last: 'Other' }),
    guardian({ id: 'g-ost', name_first: 'Otto', name_last: 'Østergaard' }),
  ]),
  pair('p-trained-moss', [
    veteran({ id: 'v-tm', name_first: 'Val', name_last: 'Other' }),
    guardian({
      id: 'g-trained-moss',
      name_first: 'Tess',
      name_last: 'Moss',
      training_complete: true,
      flight_waiver: true,
    }),
  ]),
  pair('p-see-baker', [
    veteran({ id: 'v-sb', name_first: 'Val', name_last: 'Other' }),
    guardian({
      id: 'g-see-baker',
      name_first: 'Sid',
      name_last: 'Baker',
      flight_training_see_doc: true,
    }),
  ]),
];

describe('Training check-in last-name sort and range helpers (#280)', () => {
  describe('default sort by guardian last name', () => {
    test('sorts the queue by guardian last name, then first name, case- and accent-insensitively', () => {
      const rows = filterTrainingQueueRows(unsortedPairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
      });

      const expected = [...listTrainingGuardianRows(unsortedPairs)]
        .sort((left, right) => compareExpectedGuardianNames(left.guardian, right.guardian))
        .map((row) => row.guardian.id);

      expect(ids(rows)).toEqual(expected);
      expect(ids(rows)).toEqual(['g-able-amy', 'g-able-bob', 'g-alvarez', 'g-baker', 'g-zulu', 'g-blank']);
    });

    test('places guardians with a blank last name last', () => {
      const rows = filterTrainingQueueRows(unsortedPairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
      });

      expect(ids(rows).at(-1)).toBe('g-blank');
    });

    test('does not mutate the input pairs array or nested people', () => {
      const snapshot = JSON.parse(JSON.stringify(unsortedPairs));
      const originalOrder = unsortedPairs.map((entry) => entry.pairId);

      filterTrainingQueueRows(unsortedPairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'A',
        to: 'Z',
      });

      expect(unsortedPairs.map((entry) => entry.pairId)).toEqual(originalOrder);
      expect(unsortedPairs).toEqual(snapshot);
    });
  });

  describe('From–To last-name letter range', () => {
    test('keeps every guardian, including names with no A–Z letter, when the range is A–Z', () => {
      const rows = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'A',
        to: 'Z',
      });

      expect(ids(rows).sort()).toEqual(
        listTrainingGuardianRows(rangePairs)
          .map((row) => row.guardian.id)
          .sort()
      );
      expect(ids(rows)).toContain('g-blank');
      expect(ids(rows)).toContain('g-ost');
    });

    test('matches inclusive From and To bounds on the guardian last name', () => {
      const rows = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'B',
        to: 'M',
      });

      expect(ids(rows)).toEqual(['g-brien', 'g-baker', 'g-see-baker', 'g-moss', 'g-trained-moss']);
      expect(ids(rows)).not.toContain('g-adams');
      expect(ids(rows)).not.toContain('g-ng');
    });

    test('treats From equal to To as that single letter', () => {
      const rows = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'M',
        to: 'M',
      });

      expect(ids(rows)).toEqual(['g-moss', 'g-trained-moss']);
    });

    test('folds accents and skips a leading non-letter using lastNameLetter', () => {
      expect(lastNameLetter('Álvarez')).toBe('A');
      expect(lastNameLetter("'Brien")).toBe('B');

      const accented = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'A',
        to: 'A',
      });
      expect(ids(accented)).toEqual(['g-adams', 'g-alvarez']);

      const leading = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'B',
        to: 'B',
      });
      expect(ids(leading)).toEqual(['g-brien', 'g-baker', 'g-see-baker']);
    });

    test('hides guardians with no A–Z last-name letter when the range is narrowed', () => {
      const rows = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'A',
        to: 'Y',
      });

      expect(ids(rows)).not.toContain('g-blank');
      expect(ids(rows)).not.toContain('g-ost');
      expect(ids(rows)).toContain('g-adams');
      expect(ids(rows)).not.toContain('g-zulu');
    });

    test('matches the guardian last name rather than the veteran last name', () => {
      const rows = filterTrainingQueueRows(rangePairs, {
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'Z',
        to: 'Z',
      });

      expect(ids(rows)).toEqual(['g-zulu']);
      expect(ids(rows)).not.toContain('g-adams');
    });

    test('combines the letter range with search and the active quick-filter chip', () => {
      const searched = filterTrainingQueueRows(rangePairs, {
        search: 'baker',
        quickFilter: null,
        checkedInTodayIds: new Set(),
        from: 'B',
        to: 'M',
      });
      expect(ids(searched)).toEqual(['g-baker', 'g-see-baker']);

      const notTrained = filterTrainingQueueRows(rangePairs, {
        search: '',
        quickFilter: TRAINING_QUICK_FILTERS.NOT_TRAINED,
        checkedInTodayIds: new Set(),
        from: 'B',
        to: 'M',
      });
      expect(ids(notTrained)).toEqual(['g-brien', 'g-baker', 'g-see-baker', 'g-moss']);
      expect(ids(notTrained)).not.toContain('g-trained-moss');

      const seeMedical = filterTrainingQueueRows(rangePairs, {
        search: 'sid',
        quickFilter: TRAINING_QUICK_FILTERS.SEE_DOC,
        checkedInTodayIds: new Set(),
        from: 'B',
        to: 'M',
      });
      expect(ids(seeMedical)).toEqual(['g-see-baker']);
    });
  });

  describe('chip counts and flight-wide progress', () => {
    test('quick-filter chip counts reflect the active From–To range', () => {
      const all = computeTrainingProgressStats(rangePairs, new Set(), { from: 'A', to: 'Z' });
      const narrowed = computeTrainingProgressStats(rangePairs, new Set(), { from: 'B', to: 'M' });

      expect(all.chipCounts[TRAINING_QUICK_FILTERS.NOT_TRAINED]).toBe(10);
      expect(narrowed.chipCounts[TRAINING_QUICK_FILTERS.NOT_TRAINED]).toBe(4);
      expect(narrowed.chipCounts[TRAINING_QUICK_FILTERS.SEE_DOC]).toBe(1);
      expect(narrowed.chipCounts[TRAINING_QUICK_FILTERS.MISSING_WAIVER]).toBe(4);

      const visibleNotTrained = filterTrainingQueueRows(rangePairs, {
        quickFilter: TRAINING_QUICK_FILTERS.NOT_TRAINED,
        checkedInTodayIds: new Set(),
        from: 'B',
        to: 'M',
      });
      expect(narrowed.chipCounts[TRAINING_QUICK_FILTERS.NOT_TRAINED]).toBe(visibleNotTrained.length);
    });

    test('keeps overall training progress totals flight-wide when the letter range is narrowed', () => {
      const all = computeTrainingProgressStats(rangePairs, new Set(['g-trained-moss']), {
        from: 'A',
        to: 'Z',
      });
      const narrowed = computeTrainingProgressStats(rangePairs, new Set(['g-trained-moss']), {
        from: 'B',
        to: 'M',
      });

      expect(all.total).toBe(11);
      expect(narrowed.total).toBe(11);
      expect(narrowed.trained).toBe(all.trained);
      expect(narrowed.waivers).toBe(all.waivers);
      expect(narrowed.seeDoc).toBe(all.seeDoc);
      expect(narrowed.percent).toBe(all.percent);
      expect(narrowed.checkedInToday).toBe(1);
      expect(all.checkedInToday).toBe(1);
      expect(narrowed.chipCounts[TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]).toBe(1);
    });
  });
});
