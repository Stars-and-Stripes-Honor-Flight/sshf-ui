/** @jest-environment node */

import {
  rosterIssueTypeFilterIsValid,
} from '@/components/main/flight/roster-grid-controls';

describe('roster-grid-controls', () => {
  test('rosterIssueTypeFilterIsValid accepts all and known option ids only', () => {
    const options = [{ id: 'busMismatch', label: 'Bus Mismatch', count: 2 }];
    expect(rosterIssueTypeFilterIsValid('all', options)).toBe(true);
    expect(rosterIssueTypeFilterIsValid('', options)).toBe(true);
    expect(rosterIssueTypeFilterIsValid('busMismatch', options)).toBe(true);
    expect(rosterIssueTypeFilterIsValid('stale', options)).toBe(false);
  });
});