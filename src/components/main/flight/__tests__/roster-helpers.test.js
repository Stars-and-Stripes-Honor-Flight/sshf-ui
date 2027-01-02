/** @jest-environment node */

import {
  getAssignedTo,
  getVeteranGroup,
  getPairSortGroup,
  getUniqueAssignedCallers,
  getPairStatusIssues,
  veteranHasNoGuardian,
  collectFlightIssueTypeOptions,
  pairHasIssues,
  filterPairs,
  getTrainingTypeOptions,
  sortPairs,
  getPairSortSeat,
  getPairSortBus,
  getPlaneFromBus,
  getPairSortPlane,
  flightHasBothPlanes,
  comparePairsForSeatSort,
  compareSeatNumbers,
  normalizeMedExprnc,
} from '../roster-helpers';

describe('roster-helpers', () => {
  describe('getAssignedTo', () => {
    test('returns flat assigned_to when present', () => {
      const person = { assigned_to: 'Karyn' };
      expect(getAssignedTo(person)).toBe('Karyn');
    });

    test('falls back to call.assigned_to when flat field is missing', () => {
      const person = { call: { assigned_to: 'Jim K' } };
      expect(getAssignedTo(person)).toBe('Jim K');
    });

    test('returns empty string when both are missing', () => {
      const person = {};
      expect(getAssignedTo(person)).toBe('');
    });

    test('prefers flat assigned_to over nested', () => {
      const person = { assigned_to: 'Karyn', call: { assigned_to: 'Jim K' } };
      expect(getAssignedTo(person)).toBe('Karyn');
    });

    test('trims whitespace-only values to empty string', () => {
      expect(getAssignedTo({ assigned_to: '   ' })).toBe('');
      expect(getAssignedTo({ call: { assigned_to: '\t' } })).toBe('');
      expect(getAssignedTo({ assigned_to: '  Karyn  ' })).toBe('Karyn');
    });
  });

  describe('getVeteranGroup', () => {
    test('returns trimmed group for veterans', () => {
      expect(getVeteranGroup({ type: 'Veteran', group: '  Alpha  ' })).toBe('Alpha');
    });

    test('returns empty string for whitespace-only group', () => {
      expect(getVeteranGroup({ type: 'Veteran', group: ' ' })).toBe('');
    });

    test('returns empty string for guardians', () => {
      expect(getVeteranGroup({ type: 'Guardian', group: 'Alpha' })).toBe('');
    });
  });

  describe('normalizeMedExprnc', () => {
    test('returns trimmed value when present', () => {
      expect(normalizeMedExprnc('  RN  ')).toBe('RN');
    });

    test('returns empty string for blank or literal false', () => {
      expect(normalizeMedExprnc('')).toBe('');
      expect(normalizeMedExprnc('   ')).toBe('');
      expect(normalizeMedExprnc('false')).toBe('');
      expect(normalizeMedExprnc(' FALSE ')).toBe('');
    });
  });

  describe('getPairSortGroup', () => {
    test('uses veteran group from pair', () => {
      const pair = {
        people: [
          { type: 'Veteran', group: 'Bravo' },
          { type: 'Guardian', group: 'Ignored' },
        ],
      };
      expect(getPairSortGroup(pair)).toBe('Bravo');
    });
  });

  describe('getUniqueAssignedCallers', () => {
    test('returns empty array when no callers assigned', () => {
      const pairs = [
        {
          people: [
            { type: 'Veteran', assigned_to: '' },
            { type: 'Guardian', assigned_to: '' },
          ],
        },
      ];
      expect(getUniqueAssignedCallers(pairs)).toEqual([]);
    });

    test('returns unique callers sorted alphabetically', () => {
      const pairs = [
        {
          people: [
            { type: 'Veteran', assigned_to: 'Karyn' },
            { type: 'Guardian', assigned_to: 'Karyn' },
          ],
        },
        {
          people: [
            { type: 'Veteran', assigned_to: 'Alice' },
            { type: 'Guardian', assigned_to: 'Bob' },
          ],
        },
      ];
      expect(getUniqueAssignedCallers(pairs)).toEqual(['Alice', 'Bob', 'Karyn']);
    });

    test('excludes empty caller values', () => {
      const pairs = [
        {
          people: [
            { type: 'Veteran', assigned_to: 'Karyn' },
            { type: 'Guardian', assigned_to: '' },
          ],
        },
      ];
      expect(getUniqueAssignedCallers(pairs)).toEqual(['Karyn']);
    });

    test('handles nested call.assigned_to', () => {
      const pairs = [
        {
          people: [
            { type: 'Veteran', call: { assigned_to: 'Jim K' } },
          ],
        },
      ];
      expect(getUniqueAssignedCallers(pairs)).toEqual(['Jim K']);
    });
  });

  describe('getPairStatusIssues', () => {
    test('returns empty array when pair has no issues', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            bus: 'Alpha1',
            mail_call_received: true,
          },
          {
            type: 'Guardian',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            bus: 'Alpha1',
          },
        ],
      };
      expect(getPairStatusIssues(pair)).toEqual([]);
    });

    test('includes busMismatch issue', () => {
      const pair = {
        busMismatch: true,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'busMismatch', label: 'Bus Mismatch', severity: 'warning' });
    });

    test('includes missingPairedPerson issue', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: true,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'missingPairedPerson', label: 'Missing Person', severity: 'error' });
    });

    test('does not also flag No Guardian when the paired guardian is missing from this flight', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: true,
        people: [
          {
            type: 'Veteran',
            confirmed: true,
            medical_form: true,
            medical_level: 'L1',
            bus: 'Alpha1',
            mail_call_received: true,
          },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toEqual([{ id: 'missingPairedPerson', label: 'Missing Person', severity: 'error' }]);
      expect(issues.some((issue) => issue.id === 'noGuardian')).toBe(false);
    });

    test('includes veteran not confirmed issue when confirmed is false', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: false, medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'veteranNotConfirmed', label: 'Vet Not Confirmed', severity: 'warning', personType: 'Veteran' });
    });

    test('includes veteran not confirmed issue when confirmed is undefined (issue #194)', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'veteranNotConfirmed', label: 'Vet Not Confirmed', severity: 'warning', personType: 'Veteran' });
    });

    test('does not include veteran not confirmed issue when confirmed is true', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues.some(issue => issue.id === 'veteranNotConfirmed')).toBe(false);
    });

    test('includes veteran medical form issue', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: false, medical_level: 'L1', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'veteranMedicalForm', label: 'Vet Medical Form', severity: 'warning', personType: 'Veteran' });
    });

    test('includes veteran medical level missing issue', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: '', bus: 'Alpha1' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'veteranMedicalLevel', label: 'Vet Medical Level', severity: 'warning', personType: 'Veteran' });
    });

    test('includes veteran no bus issue', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'None' }],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'veteranNoBus', label: 'Vet No Bus', severity: 'warning', personType: 'Veteran' });
    });

    test('includes guardian not confirmed issue when confirmed is false', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', confirmed: false, medical_form: true, training_complete: true, training: 'Yes', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'guardianNotConfirmed', label: 'Grd Not Confirmed', severity: 'warning', personType: 'Guardian' });
    });

    test('includes guardian not confirmed issue when confirmed is undefined (issue #194)', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', medical_form: true, training_complete: true, training: 'Yes', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'guardianNotConfirmed', label: 'Grd Not Confirmed', severity: 'warning', personType: 'Guardian' });
    });

    test('does not include guardian not confirmed issue when confirmed is true', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', confirmed: true, medical_form: true, training_complete: true, training: 'Yes', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues.some(issue => issue.id === 'guardianNotConfirmed')).toBe(false);
    });

    test('includes guardian medical form issue', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', confirmed: true, medical_form: false, training_complete: true, training: 'Yes', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'guardianMedicalForm', label: 'Grd Medical Form', severity: 'warning', personType: 'Guardian' });
    });

    test('includes guardian training incomplete issue when training_complete is false', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', confirmed: true, medical_form: true, training_complete: false, training: 'In progress', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'guardianTraining', label: 'Grd Training', severity: 'warning', personType: 'Guardian' });
    });

    test('includes guardian training incomplete issue when training is missing', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', confirmed: true, medical_form: true, training_complete: true, training: '', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'guardianTraining', label: 'Grd Training', severity: 'warning', personType: 'Guardian' });
    });

    test('includes guardian no bus issue', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
          { type: 'Guardian', confirmed: true, medical_form: true, training_complete: true, training: 'Yes', bus: 'None' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({ id: 'guardianNoBus', label: 'Grd No Bus', severity: 'warning', personType: 'Guardian' });
    });

    test('includes No Guardian when a veteran has no guardian and is otherwise complete', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues).toContainEqual({
        id: 'noGuardian',
        label: 'No Guardian',
        severity: 'error',
        personType: 'Veteran',
      });
    });

    test('does not flag a no-fly guardian who is on the pair as No Guardian', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            confirmed: true,
            medical_form: true,
            medical_level: 'L1',
            bus: 'Alpha1',
            mail_call_received: true,
          },
          {
            type: 'Guardian',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            bus: 'Alpha1',
            nofly: true,
          },
        ],
      };
      expect(getPairStatusIssues(pair).some((issue) => issue.id === 'noGuardian')).toBe(false);
      expect(getPairStatusIssues(pair)).toEqual([]);
    });

    test('still flags No Guardian when a veteran has no guardian at all', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            confirmed: true,
            medical_form: true,
            medical_level: 'L1',
            bus: 'Alpha1',
            mail_call_received: true,
          },
        ],
      };
      expect(getPairStatusIssues(pair).some((issue) => issue.id === 'noGuardian')).toBe(true);
    });

    test('does not flag guardian-only crew as No Guardian', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Guardian',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            bus: 'Alpha1',
          },
        ],
      };
      expect(getPairStatusIssues(pair).some((issue) => issue.id === 'noGuardian')).toBe(false);
    });

    test('returns multiple issues when pair has multiple problems', () => {
      const pair = {
        busMismatch: true,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: false, medical_form: false, medical_level: '', bus: 'None' },
          { type: 'Guardian', confirmed: false, medical_form: true, training_complete: false, training: '', bus: 'Alpha1' },
        ],
      };
      const issues = getPairStatusIssues(pair);
      expect(issues.length).toBeGreaterThan(5);
      expect(issues.some(i => i.id === 'busMismatch')).toBe(true);
      expect(issues.some(i => i.id === 'veteranNotConfirmed')).toBe(true);
      expect(issues.some(i => i.id === 'veteranMedicalForm')).toBe(true);
      expect(issues.some(i => i.id === 'veteranMedicalLevel')).toBe(true);
      expect(issues.some(i => i.id === 'veteranNoBus')).toBe(true);
      expect(issues.some(i => i.id === 'guardianNotConfirmed')).toBe(true);
      expect(issues.some(i => i.id === 'guardianTraining')).toBe(true);
    });
  });

  describe('pairHasIssues', () => {
    test('returns true when pair has bus mismatch', () => {
      const pair = {
        busMismatch: true,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      expect(pairHasIssues(pair)).toBe(true);
    });

    test('returns true when veteran not confirmed', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: false, medical_form: true, medical_level: 'L1', bus: 'Alpha1' }],
      };
      expect(pairHasIssues(pair)).toBe(true);
    });

    test('returns true when veteran has no bus', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [{ type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'None' }],
      };
      expect(pairHasIssues(pair)).toBe(true);
    });

    test('returns true when veteran has no guardian and is otherwise complete', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          { type: 'Veteran', confirmed: true, medical_form: true, medical_level: 'L1', bus: 'Alpha1' },
        ],
      };
      expect(pairHasIssues(pair)).toBe(true);
    });

    test('returns false when pair has no issues', () => {
      const pair = {
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            confirmed: true,
            medical_form: true,
            medical_level: 'L1',
            bus: 'Alpha1',
            mail_call_received: true,
          },
          { type: 'Guardian', confirmed: true, medical_form: true, training_complete: true, training: 'Complete', bus: 'Alpha1' },
        ],
      };
      expect(pairHasIssues(pair)).toBe(false);
    });
  });

  describe('filterPairs', () => {
    const testPairs = [
      {
        pairId: '1',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            name_first: 'John',
            name_last: 'Doe',
            phone_mbl: '920-555-0100',
            city: 'Madison, WI',
            bus: 'Alpha1',
            assigned_to: 'Karyn',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            nofly: false,
            mail_call_received: true,
          },
          {
            type: 'Guardian',
            name_first: 'Jane',
            name_last: 'Doe',
            phone_mbl: '920-555-0101',
            city: 'Madison, WI',
            bus: 'Alpha1',
            assigned_to: 'Karyn',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            nofly: false,
          },
        ],
      },
      {
        pairId: '2',
        busMismatch: true,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            name_first: 'Bob',
            name_last: 'Smith',
            phone_mbl: '608-555-0200',
            city: 'Milwaukee, WI',
            bus: 'Alpha2',
            assigned_to: 'Alice',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 2',
            nofly: false,
          },
          {
            type: 'Guardian',
            name_first: 'Sue',
            name_last: 'Smith',
            phone_mbl: '608-555-0201',
            city: 'Milwaukee, WI',
            bus: 'Alpha1',
            assigned_to: 'Alice',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            nofly: true,
          },
        ],
      },
      {
        pairId: '3',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            name_first: 'Charlie',
            name_last: 'Brown',
            phone_mbl: '414-555-0300',
            city: 'Green Bay, WI',
            bus: 'None',
            assigned_to: '',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            nofly: false,
          },
        ],
      },
    ];

    test('returns all pairs when no filters applied', () => {
      const result = filterPairs(testPairs, {});
      expect(result).toHaveLength(3);
    });

    test('filters by name (first or last)', () => {
      const result = filterPairs(testPairs, { nameFilter: 'john' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('1');
    });

    test('filters by phone number', () => {
      const result = filterPairs(testPairs, { nameFilter: '608-555' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('2');
    });

    test('filters by city', () => {
      const result = filterPairs(testPairs, { nameFilter: 'milwaukee' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('2');
    });

    test('matches guardian name, phone, or city', () => {
      const result = filterPairs(testPairs, { nameFilter: 'sue' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('2');
    });

    test('filters by status: ok excludes pairs with issues', () => {
      const result = filterPairs(testPairs, { statusFilter: 'ok' });
      // Only pair 1 has no issues (pair 2 has busMismatch, pair 3 has bus: 'None')
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('1');
      expect(result.find(p => p.pairId === '2')).toBeUndefined();
      expect(result.find(p => p.pairId === '3')).toBeUndefined();
    });

    test('filters by status: issues includes only pairs with validation issues', () => {
      const result = filterPairs(testPairs, { statusFilter: 'issues' });
      expect(result).toHaveLength(2);
      expect(result.some(p => p.pairId === '2')).toBe(true);
      expect(result.some(p => p.pairId === '3')).toBe(true);
    });

    test('filters by status: nofly includes only pairs with nofly persons', () => {
      const result = filterPairs(testPairs, { statusFilter: 'nofly' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('2');
    });

    test('filters by bus', () => {
      const result = filterPairs(testPairs, { busFilter: 'Alpha1' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('1');
    });

    test('filters by plane (Alpha, Bravo, None)', () => {
      const pairs = [
        testPairs[0],
        {
          pairId: 'bravo',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'B',
              name_last: 'Bravo',
              bus: 'Bravo1',
            },
          ],
        },
        testPairs[2],
      ];

      expect(filterPairs(pairs, { planeFilter: 'Alpha' }).map((p) => p.pairId)).toEqual(['1']);
      expect(filterPairs(pairs, { planeFilter: 'Bravo' }).map((p) => p.pairId)).toEqual(['bravo']);
      expect(filterPairs(pairs, { planeFilter: 'None' }).map((p) => p.pairId)).toEqual(['3']);
      expect(filterPairs(pairs, { planeFilter: 'all' }).map((p) => p.pairId)).toEqual(['1', 'bravo', '3']);
    });

    test('filters by assigned caller', () => {
      const result = filterPairs(testPairs, { assignedCallerFilter: 'Karyn' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('1');
    });

    test('applies multiple filters together', () => {
      const result = filterPairs(testPairs, {
        nameFilter: 'smith',
        statusFilter: 'nofly',
      });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('2');
    });

    test('issues filter includes an otherwise complete veteran with no guardian', () => {
      const pairs = [
        testPairs[0],
        {
          pairId: 'unpaired-clean',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'Uma',
              name_last: 'Unpaired',
              bus: 'Alpha1',
              confirmed: true,
              medical_form: true,
              medical_level: 'Level 1',
              nofly: false,
            },
          ],
        },
      ];

      const issues = filterPairs(pairs, { statusFilter: 'issues' });
      expect(issues.map((pair) => pair.pairId)).toEqual(['unpaired-clean']);

      const ok = filterPairs(pairs, { statusFilter: 'ok' });
      expect(ok.map((pair) => pair.pairId)).toEqual(['1']);
    });

    test('noGuardianOnly excludes a veteran whose paired guardian is missing from this flight', () => {
      const missingPaired = {
        pairId: 'missing-paired',
        busMismatch: false,
        missingPairedPerson: true,
        people: [
          {
            type: 'Veteran',
            name_first: 'Sage',
            name_last: 'Testerly',
            bus: 'Alpha4',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            nofly: false,
          },
        ],
      };
      const unpaired = testPairs.find((pair) => pair.pairId === '3');
      const result = filterPairs([...testPairs, missingPaired], { noGuardianOnly: true });
      expect(result.map((pair) => pair.pairId)).toEqual([unpaired.pairId]);
    });

    test('issue type filter for noGuardian excludes a missing paired guardian', () => {
      const missingPaired = {
        pairId: 'missing-paired',
        busMismatch: false,
        missingPairedPerson: true,
        people: [
          {
            type: 'Veteran',
            name_first: 'Sage',
            name_last: 'Testerly',
            bus: 'Alpha4',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            nofly: false,
          },
        ],
      };
      const pairs = [...testPairs, missingPaired];
      expect(filterPairs(pairs, { issueTypeFilter: 'noGuardian' }).map((pair) => pair.pairId)).toEqual(['3']);
      expect(filterPairs(pairs, { issueTypeFilter: 'missingPairedPerson' }).map((pair) => pair.pairId)).toEqual([
        'missing-paired',
      ]);
    });

    test('noGuardianOnly shows only veterans without a guardian', () => {
      const pairs = [
        ...testPairs,
        {
          pairId: 'crew',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Guardian',
              name_first: 'Crew',
              name_last: 'Only',
              bus: 'Alpha1',
              confirmed: true,
              medical_form: true,
              training_complete: true,
              training: 'Complete',
              nofly: false,
            },
          ],
        },
      ];

      const result = filterPairs(pairs, { noGuardianOnly: true });
      expect(result.map((pair) => pair.pairId)).toEqual(['3']);
    });

    test('noGuardianOnly combines with the name filter', () => {
      const result = filterPairs(testPairs, {
        nameFilter: 'doe',
        noGuardianOnly: true,
      });
      expect(result).toHaveLength(0);
    });

    test('issue type filter keeps pairs that match the issue id', () => {
      expect(filterPairs(testPairs, { issueTypeFilter: 'busMismatch' }).map((pair) => pair.pairId)).toEqual(['2']);
      expect(filterPairs(testPairs, { issueTypeFilter: 'noGuardian' }).map((pair) => pair.pairId)).toEqual(['3']);
    });

    test('training type filter keeps guardians whose training matches the selection', () => {
      const pairs = [
        {
          pairId: 'main',
          people: [
            { type: 'Veteran', name_first: 'A', name_last: 'Vet' },
            { type: 'Guardian', name_first: 'Main', name_last: 'Guard', training: 'Main' },
          ],
        },
        {
          pairId: 'web',
          people: [
            { type: 'Guardian', name_first: 'Web', name_last: 'Guard', training: 'Web' },
          ],
        },
        {
          pairId: 'alt',
          people: [
            { type: 'Guardian', name_first: 'Alt', name_last: 'Guard', training: ' Alt ' },
          ],
        },
        {
          pairId: 'unpaired',
          people: [{ type: 'Veteran', name_first: 'Solo', name_last: 'Vet' }],
        },
      ];

      expect(filterPairs(pairs, { trainingTypeFilter: [] }).map((pair) => pair.pairId)).toEqual([
        'main',
        'web',
        'alt',
        'unpaired',
      ]);
      expect(filterPairs(pairs, { trainingTypeFilter: ['Web', 'Alt'] }).map((pair) => pair.pairId)).toEqual([
        'web',
        'alt',
      ]);
      expect(filterPairs(pairs, { trainingTypeFilter: ['Main'] }).map((pair) => pair.pairId)).toEqual(['main']);
    });
  });

  describe('getTrainingTypeOptions', () => {
    test('always offers Main and Web and adds other types present on guardians', () => {
      const pairs = [
        { people: [{ type: 'Guardian', training: 'Alt' }] },
        { people: [{ type: 'Guardian', training: 'Make-up' }] },
        { people: [{ type: 'Guardian', training: 'Zoom' }] },
        { people: [{ type: 'Veteran', training: 'Ignored' }] },
        { people: [{ type: 'Guardian', training: '  ' }] },
      ];

      expect(getTrainingTypeOptions(pairs)).toEqual(['Main', 'Web', 'Alt', 'Make-up', 'Zoom']);
    });

    test('omits Alt when no guardian has that training type', () => {
      const pairs = [{ people: [{ type: 'Guardian', training: 'Web' }] }];
      expect(getTrainingTypeOptions(pairs)).toEqual(['Main', 'Web']);
    });

    test('strips medical bracket suffixes from training values', () => {
      const pairs = [
        { people: [{ type: 'Guardian', training: '[]' }] },
        { people: [{ type: 'Guardian', training: 'None []' }] },
        { people: [{ type: 'Guardian', training: 'Web [A]' }] },
      ];
      expect(getTrainingTypeOptions(pairs)).toEqual(['Main', 'Web', 'None']);
    });
  });

  describe('sortPairs', () => {
    const testPairs = [
      {
        pairId: '1',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            name_first: 'John',
            name_last: 'Doe',
            bus: 'Alpha2',
            assigned_to: 'Karyn',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            mail_call_received: true,
          },
          {
            type: 'Guardian',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            bus: 'Alpha2',
          },
        ],
      },
      {
        pairId: '2',
        busMismatch: true,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            name_first: 'Alice',
            name_last: 'Brown',
            bus: 'Alpha1',
            assigned_to: 'Bob',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
          },
        ],
      },
      {
        pairId: '3',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          {
            type: 'Veteran',
            name_first: 'Charlie',
            name_last: 'Apple',
            bus: 'Bravo1',
            assigned_to: 'Alice',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            mail_call_received: true,
          },
          {
            type: 'Guardian',
            confirmed: true,
            medical_form: true,
            training_complete: true,
            training: 'Complete',
            bus: 'Bravo1',
          },
        ],
      },
    ];

    test('sorts by veteran name (last, first)', () => {
      const result = sortPairs(testPairs, 'name');
      expect(result[0].pairId).toBe('3');
      expect(result[1].pairId).toBe('2');
      expect(result[2].pairId).toBe('1');
    });

    test('sorts by guardian last name then first name', () => {
      const pairs = [
        {
          pairId: 'zulu',
          people: [
            { type: 'Veteran', name_first: 'V', name_last: 'Vet' },
            { type: 'Guardian', name_first: 'Zara', name_last: 'Zulu' },
          ],
        },
        {
          pairId: 'alpha',
          people: [
            { type: 'Veteran', name_first: 'V', name_last: 'Vet' },
            { type: 'Guardian', name_first: 'Amy', name_last: 'Alpha' },
          ],
        },
        {
          pairId: 'alpha-tie',
          people: [
            { type: 'Veteran', name_first: 'X', name_last: 'Extra' },
            { type: 'Guardian', name_first: 'Bob', name_last: 'Alpha' },
          ],
        },
      ];

      expect(sortPairs(pairs, 'guardianName').map((pair) => pair.pairId)).toEqual([
        'alpha',
        'alpha-tie',
        'zulu',
      ]);
    });

    test('sorts unpaired veterans after pairs with a guardian, by veteran name', () => {
      const pairs = [
        {
          pairId: 'unpaired-z',
          people: [{ type: 'Veteran', name_first: 'U', name_last: 'Zebra' }],
        },
        {
          pairId: 'paired',
          people: [
            { type: 'Veteran', name_first: 'V', name_last: 'Vet' },
            { type: 'Guardian', name_first: 'G', name_last: 'Middle' },
          ],
        },
        {
          pairId: 'unpaired-a',
          people: [{ type: 'Veteran', name_first: 'U', name_last: 'Apple' }],
        },
      ];

      expect(sortPairs(pairs, 'guardianName').map((pair) => pair.pairId)).toEqual([
        'paired',
        'unpaired-a',
        'unpaired-z',
      ]);
    });

    test('sorts guardian-only crew by guardian name', () => {
      const pairs = [
        {
          pairId: 'crew-bravo',
          people: [{ type: 'Guardian', name_first: 'C', name_last: 'Bravo' }],
        },
        {
          pairId: 'vet-alpha',
          people: [
            { type: 'Veteran', name_first: 'V', name_last: 'Vet' },
            { type: 'Guardian', name_first: 'G', name_last: 'Alpha' },
          ],
        },
        {
          pairId: 'crew-alpha',
          people: [{ type: 'Guardian', name_first: 'C', name_last: 'Alpha' }],
        },
      ];

      expect(sortPairs(pairs, 'guardianName').map((pair) => pair.pairId)).toEqual([
        'crew-alpha',
        'vet-alpha',
        'crew-bravo',
      ]);
    });

    test('sorts by bus assignment', () => {
      const result = sortPairs(testPairs, 'bus');
      expect(result[0].pairId).toBe('2');
      expect(result[1].pairId).toBe('1');
      expect(result[2].pairId).toBe('3');
    });

    test('sorts by assignment (caller name)', () => {
      const result = sortPairs(testPairs, 'assignment');
      expect(result[0].pairId).toBe('3');
      expect(result[1].pairId).toBe('2');
      expect(result[2].pairId).toBe('1');
    });

    test('sorts by med experience (case-insensitive; blanks and false last; name tiebreaker)', () => {
      const pairs = [
        {
          pairId: 'blank',
          people: [
            { type: 'Veteran', name_last: 'Zebra', name_first: 'Z' },
            { type: 'Guardian', med_exprnc: '' },
          ],
        },
        {
          pairId: 'false-literal',
          people: [
            { type: 'Veteran', name_last: 'Young', name_first: 'Y' },
            { type: 'Guardian', med_exprnc: 'false' },
          ],
        },
        {
          pairId: 'nurse',
          people: [
            { type: 'Veteran', name_last: 'Nelson', name_first: 'N' },
            { type: 'Guardian', med_exprnc: 'nurse' },
          ],
        },
        {
          pairId: 'paramedic',
          people: [
            { type: 'Veteran', name_last: 'Parker', name_first: 'P' },
            { type: 'Guardian', med_exprnc: 'Paramedic' },
          ],
        },
        {
          pairId: 'nurse-tie-a',
          people: [
            { type: 'Veteran', name_last: 'Adams', name_first: 'A' },
            { type: 'Guardian', med_exprnc: 'Nurse' },
          ],
        },
        {
          pairId: 'nurse-tie-z',
          people: [
            { type: 'Veteran', name_last: 'Zimmer', name_first: 'Z' },
            { type: 'Guardian', med_exprnc: 'nurse' },
          ],
        },
      ];

      expect(sortPairs(pairs, 'medExprnc').map((pair) => pair.pairId)).toEqual([
        'nurse-tie-a',
        'nurse',
        'nurse-tie-z',
        'paramedic',
        'false-literal',
        'blank',
      ]);
    });

    test('sorts by flight group (veteran group, trimmed)', () => {
      const groupPairs = [
        {
          pairId: 'z',
          people: [{ type: 'Veteran', name_last: 'Z', name_first: 'Z', group: '  Zulu  ' }],
        },
        {
          pairId: 'a',
          people: [{ type: 'Veteran', name_last: 'A', name_first: 'A', group: 'Alpha' }],
        },
        {
          pairId: 'm',
          people: [{ type: 'Veteran', name_last: 'M', name_first: 'M', group: ' ' }],
        },
      ];
      const result = sortPairs(groupPairs, 'group');
      expect(result.map((p) => p.pairId)).toEqual(['m', 'a', 'z']);
    });

    test('sorts by status (issues first, then OK)', () => {
      const result = sortPairs(testPairs, 'status');
      // pair 2 has busMismatch, so it comes first
      // pairs 1 and 3 have no issues, sorted by name (Apple < Doe)
      expect(result[0].pairId).toBe('2');
      expect(result[1].pairId).toBe('3');
      expect(result[2].pairId).toBe('1');
    });

    test('sorts an otherwise complete unpaired veteran ahead of a paired OK row', () => {
      const pairs = [
        {
          pairId: 'ok',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'Pat',
              name_last: 'Apple',
              bus: 'Alpha1',
              confirmed: true,
              medical_form: true,
              medical_level: 'Level 1',
              mail_call_received: true,
            },
            {
              type: 'Guardian',
              confirmed: true,
              medical_form: true,
              training_complete: true,
              training: 'Complete',
              bus: 'Alpha1',
            },
          ],
        },
        {
          pairId: 'unpaired',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'Uma',
              name_last: 'Zebra',
              bus: 'Alpha1',
              confirmed: true,
              medical_form: true,
              medical_level: 'Level 1',
            },
          ],
        },
      ];

      expect(sortPairs(pairs, 'status').map((pair) => pair.pairId)).toEqual(['unpaired', 'ok']);
    });

    test('does not mutate original array', () => {
      const original = [...testPairs];
      sortPairs(testPairs, 'name');
      expect(testPairs).toEqual(original);
    });

    test('returns unsorted copy when sortBy is invalid', () => {
      const result = sortPairs(testPairs, 'invalid');
      expect(result).toEqual(testPairs);
      expect(result).not.toBe(testPairs);
    });

    test('sorts by seat (row then letter; empty seats last)', () => {
      const seatPairs = [
        {
          pairId: 'empty',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'No',
              name_last: 'Seat',
              bus: 'Alpha1',
              seat: '',
            },
          ],
        },
        {
          pairId: 'late',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'Late',
              name_last: 'Row',
              bus: 'Alpha1',
              seat: '11B',
            },
          ],
        },
        {
          pairId: 'early',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'Early',
              name_last: 'Row',
              bus: 'Alpha1',
              seat: '3A',
            },
          ],
        },
        {
          pairId: 'same-row-b',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              name_first: 'Same',
              name_last: 'B',
              bus: 'Alpha1',
              seat: '03B',
            },
          ],
        },
      ];

      const result = sortPairs(seatPairs, 'seat');
      expect(result.map((p) => p.pairId)).toEqual(['early', 'same-row-b', 'late', 'empty']);
    });

    test('sorts by seat across planes before row and letter (issue #259)', () => {
      const seatPairs = [
        {
          pairId: 'bravo-same',
          people: [
            {
              type: 'Veteran',
              name_first: 'B',
              name_last: 'Bravo',
              bus: 'Bravo1',
              seat: '4A',
            },
          ],
        },
        {
          pairId: 'alpha-same',
          people: [
            {
              type: 'Veteran',
              name_first: 'A',
              name_last: 'Alpha',
              bus: 'Alpha1',
              seat: '4A',
            },
          ],
        },
        {
          pairId: 'none-bus',
          people: [
            {
              type: 'Veteran',
              name_first: 'N',
              name_last: 'None',
              bus: 'None',
              seat: '1A',
            },
          ],
        },
      ];

      expect(sortPairs(seatPairs, 'seat').map((p) => p.pairId)).toEqual([
        'alpha-same',
        'bravo-same',
        'none-bus',
      ]);
    });

    test('sorts by guardian seat when pair has no veteran', () => {
      const guardianOnly = [
        {
          pairId: 'g1',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Guardian',
              name_first: 'G',
              name_last: 'One',
              bus: 'Alpha1',
              seat: '5C',
            },
          ],
        },
        {
          pairId: 'g2',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Guardian',
              name_first: 'G',
              name_last: 'Two',
              bus: 'Alpha1',
              seat: '2A',
            },
          ],
        },
      ];

      const result = sortPairs(guardianOnly, 'seat');
      expect(result.map((p) => p.pairId)).toEqual(['g2', 'g1']);
    });
  });

  describe('getPairSortSeat', () => {
    test('uses veteran seat when present', () => {
      const pair = {
        people: [
          { type: 'Veteran', seat: '12A' },
          { type: 'Guardian', seat: '99Z' },
        ],
      };
      expect(getPairSortSeat(pair)).toBe('12A');
    });

    test('uses guardian seat when veteran is missing', () => {
      const pair = {
        people: [{ type: 'Guardian', seat: '4D' }],
      };
      expect(getPairSortSeat(pair)).toBe('4D');
    });

    test('uses guardian seat when veteran has no seat', () => {
      const pair = {
        people: [
          { type: 'Veteran', seat: '' },
          { type: 'Guardian', seat: '4D' },
        ],
      };
      expect(getPairSortSeat(pair)).toBe('4D');
    });

    test('returns empty string when no seats assigned', () => {
      const pair = {
        people: [
          { type: 'Veteran', seat: '' },
          { type: 'Guardian', seat: '' },
        ],
      };
      expect(getPairSortSeat(pair)).toBe('');
    });
  });

  describe('compareSeatNumbers', () => {
    test('orders by row numerically (leading zero ignored)', () => {
      expect(compareSeatNumbers('3A', '11B')).toBeLessThan(0);
      expect(compareSeatNumbers('03A', '11B')).toBeLessThan(0);
    });

    test('treats 3A and 03A as the same row', () => {
      expect(compareSeatNumbers('3A', '03A')).toBe(0);
    });

    test('breaks ties by seat letter within the same row', () => {
      expect(compareSeatNumbers('3A', '3B')).toBeLessThan(0);
      expect(compareSeatNumbers('03B', '3A')).toBeGreaterThan(0);
    });

    test('sorts empty or missing seats after assigned seats', () => {
      expect(compareSeatNumbers('', '1A')).toBeGreaterThan(0);
      expect(compareSeatNumbers('1A', '')).toBeLessThan(0);
      expect(compareSeatNumbers('', '')).toBe(0);
    });

    test('sorts unparseable seats after valid seats', () => {
      expect(compareSeatNumbers('TBD', '2A')).toBeGreaterThan(0);
    });
  });

  describe('getPlaneFromBus', () => {
    test('maps Alpha buses to Alpha', () => {
      expect(getPlaneFromBus('Alpha1')).toBe('Alpha');
      expect(getPlaneFromBus('Alpha5')).toBe('Alpha');
    });

    test('maps Bravo buses to Bravo', () => {
      expect(getPlaneFromBus('Bravo2')).toBe('Bravo');
    });

    test('maps None, blank, and unknown buses to None', () => {
      expect(getPlaneFromBus('None')).toBe('None');
      expect(getPlaneFromBus('')).toBe('None');
      expect(getPlaneFromBus(undefined)).toBe('None');
      expect(getPlaneFromBus('Charlie1')).toBe('None');
    });
  });

  describe('getPairSortPlane', () => {
    test('derives plane from pair bus via veteran then guardian', () => {
      expect(
        getPairSortPlane({
          people: [
            { type: 'Veteran', bus: 'Bravo1' },
            { type: 'Guardian', bus: 'Alpha1' },
          ],
        })
      ).toBe('Bravo');

      expect(
        getPairSortPlane({
          people: [{ type: 'Guardian', bus: 'Alpha3' }],
        })
      ).toBe('Alpha');
    });
  });

  describe('flightHasBothPlanes', () => {
    test('is true only when both Alpha and Bravo pairs exist', () => {
      const alphaOnly = [{ people: [{ type: 'Veteran', bus: 'Alpha1' }] }];
      const both = [
        { people: [{ type: 'Veteran', bus: 'Alpha1' }] },
        { people: [{ type: 'Veteran', bus: 'Bravo1' }] },
      ];
      expect(flightHasBothPlanes(alphaOnly)).toBe(false);
      expect(flightHasBothPlanes(both)).toBe(true);
    });
  });

  describe('comparePairsForSeatSort', () => {
    test('tie-breaks by veteran name when plane and seat match', () => {
      const pairA = {
        people: [{ type: 'Veteran', name_first: 'Amy', name_last: 'Alpha', bus: 'Alpha1', seat: '2A' }],
      };
      const pairB = {
        people: [{ type: 'Veteran', name_first: 'Bob', name_last: 'Zulu', bus: 'Alpha2', seat: '2A' }],
      };
      expect(comparePairsForSeatSort(pairA, pairB)).toBeLessThan(0);
    });
  });

  describe('getPairSortBus', () => {
    test('uses veteran bus when present', () => {
      const pair = {
        people: [
          { type: 'Veteran', bus: 'Alpha1' },
          { type: 'Guardian', bus: 'Alpha2' },
        ],
      };
      expect(getPairSortBus(pair)).toBe('Alpha1');
    });

    test('uses guardian bus when veteran is missing (crew)', () => {
      const pair = {
        people: [{ type: 'Guardian', bus: 'Bravo1' }],
      };
      expect(getPairSortBus(pair)).toBe('Bravo1');
    });

    test('uses guardian bus when veteran has no bus', () => {
      const pair = {
        people: [
          { type: 'Veteran', bus: '' },
          { type: 'Guardian', bus: 'Alpha1' },
        ],
      };
      expect(getPairSortBus(pair)).toBe('Alpha1');
    });

    test('uses guardian bus when veteran bus is None', () => {
      const pair = {
        people: [
          { type: 'Veteran', bus: 'None' },
          { type: 'Guardian', bus: 'Alpha1' },
        ],
      };
      expect(getPairSortBus(pair)).toBe('Alpha1');
    });

    test('returns None when no buses assigned', () => {
      const pair = {
        people: [
          { type: 'Veteran', bus: '' },
          { type: 'Guardian', bus: '' },
        ],
      };
      expect(getPairSortBus(pair)).toBe('None');
    });

    test('returns None when only guardian has no bus', () => {
      const pair = {
        people: [{ type: 'Guardian', bus: '' }],
      };
      expect(getPairSortBus(pair)).toBe('None');
    });
  });

  describe('sortPairs - bus sorting with crew', () => {
    test('sorts crew by guardian bus along with veteran+guardian pairs', () => {
      const pairs = [
        {
          pairId: 'crew-bravo',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'Bravo', bus: 'Bravo1' },
          ],
        },
        {
          pairId: 'vet-alpha',
          people: [
            { type: 'Veteran', name_first: 'Vet', name_last: 'Alpha', bus: 'Alpha1' },
            { type: 'Guardian', name_first: 'Grd', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
        {
          pairId: 'crew-alpha',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
      ];

      const result = sortPairs(pairs, 'bus');
      expect(result.map((p) => p.pairId)).toEqual(['vet-alpha', 'crew-alpha', 'crew-bravo']);
    });

    test('sorts crew with None bus along with other None buses', () => {
      const pairs = [
        {
          pairId: 'crew-none',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'None', bus: 'None' },
          ],
        },
        {
          pairId: 'vet-alpha',
          people: [
            { type: 'Veteran', name_first: 'Vet', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
        {
          pairId: 'vet-none',
          people: [
            { type: 'Veteran', name_first: 'Vet', name_last: 'None', bus: 'None' },
          ],
        },
      ];

      const result = sortPairs(pairs, 'bus');
      expect(result[0].pairId).toBe('vet-alpha');
      const noneBuses = result.slice(1).map((p) => p.pairId);
      expect(noneBuses).toContain('crew-none');
      expect(noneBuses).toContain('vet-none');
    });
  });

  describe('filterPairs - bus filtering with crew', () => {
    test('includes crew when filtering by guardian bus', () => {
      const pairs = [
        {
          pairId: 'crew-alpha',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
        {
          pairId: 'vet-alpha',
          people: [
            { type: 'Veteran', name_first: 'Vet', name_last: 'Alpha', bus: 'Alpha1' },
            { type: 'Guardian', name_first: 'Grd', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
        {
          pairId: 'crew-bravo',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'Bravo', bus: 'Bravo1' },
          ],
        },
      ];

      const result = filterPairs(pairs, { busFilter: 'Alpha1' });
      expect(result).toHaveLength(2);
      expect(result.some((p) => p.pairId === 'crew-alpha')).toBe(true);
      expect(result.some((p) => p.pairId === 'vet-alpha')).toBe(true);
    });

    test('excludes crew when their guardian bus does not match filter', () => {
      const pairs = [
        {
          pairId: 'crew-bravo',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'Bravo', bus: 'Bravo1' },
          ],
        },
        {
          pairId: 'vet-alpha',
          people: [
            { type: 'Veteran', name_first: 'Vet', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
      ];

      const result = filterPairs(pairs, { busFilter: 'Alpha1' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('vet-alpha');
    });

    test('includes crew with None bus when filtering by None', () => {
      const pairs = [
        {
          pairId: 'crew-none',
          people: [
            { type: 'Guardian', name_first: 'Crew', name_last: 'None', bus: 'None' },
          ],
        },
        {
          pairId: 'vet-alpha',
          people: [
            { type: 'Veteran', name_first: 'Vet', name_last: 'Alpha', bus: 'Alpha1' },
          ],
        },
      ];

      const result = filterPairs(pairs, { busFilter: 'None' });
      expect(result).toHaveLength(1);
      expect(result[0].pairId).toBe('crew-none');
    });
  });

  describe('veteran missing mail (issue #284)', () => {
    const VETERAN_MISSING_MAIL = {
      id: 'veteranMissingMail',
      label: 'Vet Missing Mail',
      severity: 'warning',
      personType: 'Veteran',
    };

    function issueIds(pair) {
      return getPairStatusIssues(pair).map((issue) => issue.id);
    }

    function mailPair({
      pairId = 'pair',
      mailCallReceived = false,
      includeMail = true,
      includeGuardian = true,
      includeVeteran = true,
      trainingComplete = true,
      includeTrainingComplete = true,
      nofly = false,
      veteran = {},
      guardian = {},
    } = {}) {
      const people = [];

      if (includeVeteran) {
        const veteranPerson = {
          type: 'Veteran',
          name_first: 'Zoe',
          name_last: 'Zeta',
          confirmed: true,
          medical_form: true,
          medical_level: 'L1',
          bus: 'Alpha1',
          ...veteran,
        };
        if (includeMail) {
          veteranPerson.mail_call_received = mailCallReceived;
        }
        people.push(veteranPerson);
      }

      if (includeGuardian) {
        const guardianPerson = {
          type: 'Guardian',
          name_first: 'Gary',
          name_last: 'Zeta',
          confirmed: true,
          medical_form: true,
          training: 'Main',
          bus: 'Alpha1',
          nofly,
          ...guardian,
        };
        if (includeTrainingComplete) {
          guardianPerson.training_complete = trainingComplete;
        }
        people.push(guardianPerson);
      }

      return {
        pairId,
        busMismatch: false,
        missingPairedPerson: false,
        people,
      };
    }

    test('adds Vet Missing Mail only when the guardian is trained and mail is not received', () => {
      expect(getPairStatusIssues(mailPair({ mailCallReceived: false }))).toContainEqual(VETERAN_MISSING_MAIL);
      expect(getPairStatusIssues(mailPair({ includeMail: false }))).toContainEqual(VETERAN_MISSING_MAIL);
      expect(getPairStatusIssues(mailPair({ mailCallReceived: null }))).toContainEqual(VETERAN_MISSING_MAIL);

      expect(issueIds(mailPair({ mailCallReceived: true }))).not.toContain('veteranMissingMail');
      expect(issueIds(mailPair({ mailCallReceived: false, trainingComplete: false }))).not.toContain(
        'veteranMissingMail'
      );
      expect(issueIds(mailPair({ includeMail: false, includeTrainingComplete: false }))).not.toContain(
        'veteranMissingMail'
      );
    });

    test('does not flag a pair with no guardian, and still flags a trained no-fly guardian', () => {
      expect(getPairStatusIssues(mailPair({ mailCallReceived: false, nofly: true }))).toContainEqual(
        VETERAN_MISSING_MAIL
      );
      expect(issueIds(mailPair({ includeGuardian: false, mailCallReceived: false }))).not.toContain(
        'veteranMissingMail'
      );
      expect(issueIds(mailPair({ includeVeteran: false }))).not.toContain('veteranMissingMail');
    });

    test('issues filter keeps a trained pair that is missing mail and ok keeps a pair whose mail was received', () => {
      const missing = mailPair({ pairId: 'missing', mailCallReceived: false });
      const ready = mailPair({ pairId: 'ready', mailCallReceived: true });

      expect(filterPairs([missing, ready], { statusFilter: 'issues' }).map((pair) => pair.pairId)).toEqual(['missing']);
      expect(filterPairs([missing, ready], { statusFilter: 'ok' }).map((pair) => pair.pairId)).toEqual(['ready']);
    });

    test('status sort lists a vet missing mail pair before an otherwise ready pair', () => {
      const missing = mailPair({
        pairId: 'missing',
        mailCallReceived: false,
        veteran: { name_first: 'Zoe', name_last: 'Zeta' },
      });
      const ready = mailPair({
        pairId: 'ready',
        mailCallReceived: true,
        veteran: { name_first: 'Ann', name_last: 'Apple' },
      });

      expect(sortPairs([ready, missing], 'status').map((pair) => pair.pairId)).toEqual(['missing', 'ready']);
    });

    test('missing mail only keeps veterans without mail received and drops guardian-only rows', () => {
      const pairs = [
        mailPair({ pairId: 'false-flag', mailCallReceived: false }),
        mailPair({ pairId: 'missing-flag', includeMail: false }),
        mailPair({ pairId: 'null-flag', mailCallReceived: null }),
        mailPair({ pairId: 'received', mailCallReceived: true }),
        mailPair({ pairId: 'crew', includeVeteran: false }),
        mailPair({ pairId: 'unpaired', includeGuardian: false, mailCallReceived: false }),
      ];

      expect(filterPairs(pairs, { missingMailOnly: true }).map((pair) => pair.pairId)).toEqual([
        'false-flag',
        'missing-flag',
        'null-flag',
        'unpaired',
      ]);
    });
  });
  describe('filterPairs - crew filter (issue #240)', () => {
    function crewPair(pairId, people) {
      return {
        pairId,
        busMismatch: false,
        missingPairedPerson: false,
        people,
      };
    }

    function veteran(extra = {}) {
      return {
        type: 'Veteran',
        name_first: 'Pat',
        name_last: 'Veteran',
        bus: 'Alpha1',
        confirmed: true,
        medical_form: true,
        medical_level: 'Level 1',
        nofly: false,
        ...extra,
      };
    }

    function guardian(extra = {}) {
      return {
        type: 'Guardian',
        name_first: 'Gail',
        name_last: 'Guardian',
        bus: 'Alpha1',
        confirmed: true,
        medical_form: true,
        training_complete: true,
        training: 'Complete',
        nofly: false,
        ...extra,
      };
    }

    const pairs = [
      crewPair('captain', [
        veteran({ name_last: 'CaptainVet' }),
        guardian({ crew: { crew_position: 'Bus Captain', comms_username: '' } }),
      ]),
      crewPair('lead', [
        veteran({ name_last: 'LeadVet', bus: 'Bravo1' }),
        guardian({ bus: 'Bravo1', crew: { crew_position: 'Tour Lead', comms_username: 'lead1' } }),
      ]),
      crewPair('username-only', [
        veteran({ name_last: 'RadioVet' }),
        guardian({ crew: { crew_position: '', comms_username: 'radio.user' } }),
      ]),
      crewPair('blank-position', [
        veteran({ name_last: 'BlankVet' }),
        guardian({ crew: { crew_position: '   ', comms_username: 'spaces' } }),
      ]),
      crewPair('no-crew', [veteran({ name_last: 'PlainVet' }), guardian()]),
      crewPair('solo', [
        guardian({ name_last: 'Solo', crew: { crew_position: 'Photographer', comms_username: 'shutter' } }),
      ]),
      crewPair('veteran-only', [veteran({ name_last: 'Alone', crew: { crew_position: 'PR', comms_username: 'vet' } })]),
    ];

    function ids(result) {
      return result.map((pair) => pair.pairId);
    }

    test('keeps every pair when the crew filter is all or omitted', () => {
      expect(ids(filterPairs(pairs, { crewFilter: 'all' }))).toEqual([
        'captain',
        'lead',
        'username-only',
        'blank-position',
        'no-crew',
        'solo',
        'veteran-only',
      ]);
      expect(ids(filterPairs(pairs, {}))).toEqual([
        'captain',
        'lead',
        'username-only',
        'blank-position',
        'no-crew',
        'solo',
        'veteran-only',
      ]);
    });

    test('keeps pairs whose guardian has any position, including unpaired guardians', () => {
      expect(ids(filterPairs(pairs, { crewFilter: 'any' }))).toEqual(['captain', 'lead', 'solo']);
    });

    test('keeps only guardians in the selected position', () => {
      expect(ids(filterPairs(pairs, { crewFilter: 'Bus Captain' }))).toEqual(['captain']);
      expect(ids(filterPairs(pairs, { crewFilter: 'Photographer' }))).toEqual(['solo']);
      expect(ids(filterPairs(pairs, { crewFilter: 'PR' }))).toEqual([]);
    });

    test('applies the crew filter together with the bus filter', () => {
      expect(ids(filterPairs(pairs, { crewFilter: 'any', busFilter: 'Alpha1' }))).toEqual(['captain', 'solo']);
    });
  });

  describe('veteranHasNoGuardian', () => {
    const completeVeteran = {
      type: 'Veteran',
      confirmed: true,
      medical_form: true,
      medical_level: 'Level 1',
      bus: 'Alpha4',
      mail_call_received: true,
    };

    test('is false when the paired guardian is missing from this flight', () => {
      expect(
        veteranHasNoGuardian({
          busMismatch: false,
          missingPairedPerson: true,
          people: [completeVeteran],
        })
      ).toBe(false);
    });

    test('is true when the veteran has no guardian at all', () => {
      expect(
        veteranHasNoGuardian({
          busMismatch: false,
          missingPairedPerson: false,
          people: [completeVeteran],
        })
      ).toBe(true);
    });

    test('is false when a guardian is on the pair', () => {
      expect(
        veteranHasNoGuardian({
          busMismatch: false,
          missingPairedPerson: false,
          people: [completeVeteran, { type: 'Guardian', confirmed: true }],
        })
      ).toBe(false);
    });
  });

  describe('collectFlightIssueTypeOptions', () => {
    test('counts Missing Person without also counting No Guardian for a missing paired guardian', () => {
      const pairs = [
        {
          pairId: 'missing-paired',
          busMismatch: false,
          missingPairedPerson: true,
          people: [
            {
              type: 'Veteran',
              confirmed: true,
              medical_form: true,
              medical_level: 'Level 1',
              bus: 'Alpha4',
              mail_call_received: true,
            },
          ],
        },
        {
          pairId: 'unpaired',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              confirmed: true,
              medical_form: true,
              medical_level: 'Level 1',
              bus: 'Alpha1',
              mail_call_received: true,
            },
          ],
        },
      ];
      const options = collectFlightIssueTypeOptions(pairs);
      expect(options.find((option) => option.id === 'missingPairedPerson')?.count).toBe(1);
      expect(options.find((option) => option.id === 'noGuardian')?.count).toBe(1);
    });
  });
});
