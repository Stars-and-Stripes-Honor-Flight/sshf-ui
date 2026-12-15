/** @jest-environment node */

import { classifySearchResults } from '@/lib/search-match';

describe('classifySearchResults', () => {
  test('classifies case-insensitive name substrings across first, last, and full names', () => {
    const rows = [
      { name: 'Casey', lastname: 'Quinn' },
      { name: 'Quinn', lastname: 'Jones' },
      { name: 'Alex', lastname: 'Qinn' },
    ];

    expect(classifySearchResults(rows, ' quIN ', 'name')).toEqual({
      exactMatches: rows.slice(0, 2),
      similarMatches: [rows[2]],
    });
    expect(classifySearchResults(rows, 'casey quinn', 'name')).toEqual({
      exactMatches: [rows[0]],
      similarMatches: rows.slice(1),
    });
  });

  test('matches phone queries against normalized digits in each phone number', () => {
    const rows = [
      { phone: '(414) 555-0199' },
      { phone: '555-0100', phone2: '414.555.0188' },
      { phone: '(415) 555-0199' },
    ];

    expect(classifySearchResults(rows, '414-555', 'phone')).toEqual({
      exactMatches: rows.slice(0, 2),
      similarMatches: [rows[2]],
    });
  });

  test('keeps all results unclassified when there is no active query', () => {
    const rows = [{ name: 'Casey', lastname: 'Quinn' }];

    expect(classifySearchResults(rows, '', 'name')).toEqual({
      exactMatches: rows,
      similarMatches: [],
    });
  });
});
