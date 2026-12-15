/** @jest-environment node */

import { VET_TYPES } from '@/lib/review/constants';

import {
  WAITLIST_CONFLICT_OPTIONS,
  countWaitlistActiveFilters,
  waitlistHasActiveFilters,
} from '@/components/main/waitlist/waitlist-controls';

describe('waitlist-controls', () => {
  test('WAITLIST_CONFLICT_OPTIONS follows VET_TYPES plus All conflicts', () => {
    expect(WAITLIST_CONFLICT_OPTIONS[0]).toEqual({ value: '', label: 'All conflicts' });
    expect(WAITLIST_CONFLICT_OPTIONS.slice(1).map((option) => option.value)).toEqual(VET_TYPES);
  });

  test('countWaitlistActiveFilters counts a trimmed last-name query like waitlistHasActiveFilters', () => {
    expect(
      countWaitlistActiveFilters({
        waitlistType: 'veterans',
        q: '  Wei ',
        vet_type: '',
        group: '',
        status: '',
      })
    ).toBe(1);
    expect(
      waitlistHasActiveFilters({ q: '  Wei ', vet_type: '', group: '', status: '' })
    ).toBe(true);
    expect(
      countWaitlistActiveFilters({
        waitlistType: 'guardians',
        q: '',
        vet_type: 'Korea',
        group: '855',
        status: 'Active',
      })
    ).toBe(1);
  });
});