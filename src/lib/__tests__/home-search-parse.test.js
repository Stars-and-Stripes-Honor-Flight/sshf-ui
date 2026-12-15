/** @jest-environment node */

import { catalogField, catalogFixture, SEEDED_SEARCHES } from '@/test/home-search-fixtures';

import {
  buildStructuredRequest,
  formatConditionChipLabel,
  parseSearchText,
  partitionSearchDraft,
  shapeCondition,
  structuredSearchPayload,
  validateSavedSearch,
} from '../home-search-parse';

function parsed(input, catalog = catalogFixture()) {
  return parseSearchText(input, catalog);
}

function built(input, catalog = catalogFixture()) {
  return buildStructuredRequest(parsed(input, catalog), catalog);
}

describe('home search text parser', () => {
  test('vet smith sets Veteran and keeps the leftover name', () => {
    const catalog = catalogFixture();
    const result = parsed('vet smith', catalog);

    expect(result.types).toEqual(['Veteran']);
    expect(result.text).toBe('smith');
    expect(result.conditions).toEqual([]);
    expect(built('vet smith', catalog)).toEqual({
      ok: true,
      body: { types: ['Veteran'], text: 'smith', limit: 25 },
    });
  });

  test.each([
    ['vet', 'Veteran'],
    ['veteran', 'Veteran'],
    ['Vet', 'Veteran'],
    ['guardian', 'Guardian'],
    ['gdn', 'Guardian'],
    ['GUARDIAN', 'Guardian'],
  ])('%s is a record-type keyword for %s and is omitted from free text', (input, type) => {
    const result = parsed(input);

    expect(result.types).toEqual([type]);
    expect(result.text).toBe('');
    expect(built(input)).toEqual({
      ok: true,
      body: { types: [type], limit: 25 },
    });
  });

  test('a search with no record-type keyword still sends Veteran and Guardian', () => {
    const result = parsed('Smith');

    expect(result.types).toBeUndefined();
    expect(result.text).toBe('Smith');
    expect(result.conditions).toEqual([]);
    expect(built('Smith')).toEqual({
      ok: true,
      body: { types: ['Veteran', 'Guardian'], text: 'Smith', limit: 25 },
    });
  });

  test('the posted body keeps only contract fields and rejects an operator outside the enum', () => {
    const catalog = catalogFixture();
    expect(buildStructuredRequest({
      types: ['Veteran'],
      text: 'smith',
      conditions: [{ field: 'flight.id', op: 'contains', value: 'Nov-2026', note: 'drop me' }],
      selector: { name: 'nope' },
      bookmark: 'not-on-a-new-search',
    }, catalog)).toEqual({
      ok: true,
      body: {
        types: ['Veteran'],
        text: 'smith',
        conditions: [{ field: 'flight.id', op: 'contains', value: 'Nov-2026' }],
        limit: 25,
      },
    });

    const badOp = buildStructuredRequest({
      conditions: [{ field: 'flight.id', op: 'regex', value: 'Nov' }],
    }, catalog);
    expect(badOp.ok).toBe(false);
    expect(badOp.body).toBeUndefined();
    expect(badOp.reasons.join(' ')).toMatch(/regex/);
  });

  test('a paging payload adds both record types when none were stored and keeps a short bookmark', () => {
    expect(structuredSearchPayload({ text: 'smith', limit: 25, extra: true }, 'bookmark-page-2')).toEqual({
      ok: true,
      body: {
        types: ['Veteran', 'Guardian'],
        text: 'smith',
        limit: 25,
        bookmark: 'bookmark-page-2',
      },
    });

    const tooLong = structuredSearchPayload({ text: 'smith' }, 'x'.repeat(2001));
    expect(tooLong.ok).toBe(false);
    expect(tooLong.body).toBeUndefined();
    expect(tooLong.reasons.join(' ')).toMatch(/2000/);
  });

  test('veterans is not a keyword prefix and stays in the free text', () => {
    const result = parsed('veterans Smith');

    expect(result.types).toBeUndefined();
    expect(result.text).toBe('veterans Smith');
    expect(result.conditions).toEqual([]);
  });

  test('flight: maps to a case-sensitive flight.id contains condition', () => {
    const result = parsed('flight:Nov-2026');

    expect(result.conditions).toEqual([{ field: 'flight.id', op: 'contains', value: 'Nov-2026' }]);
    expect(result.text).toBe('');
    expect(built('flight:Nov-2026')).toEqual({
      ok: true,
      body: {
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.id', op: 'contains', value: 'Nov-2026' }],
        limit: 25,
      },
    });
  });

  test('bus: keeps a multi-word color label and stops at the next known key', () => {
    const result = parsed('bus:Alpha Green status:Active');

    expect(result.conditions).toEqual([
      { field: 'flight.bus', op: 'is', value: 'Alpha Green' },
      { field: 'flight.status', op: 'is', value: 'Active' },
    ]);
    expect(result.text).toBe('');
  });

  test('a bus code is accepted and posted unchanged', () => {
    const result = parsed('bus:Alpha4');

    expect(result.conditions).toEqual([{ field: 'flight.bus', op: 'is', value: 'Alpha4' }]);
  });

  test('a text value also runs until the next known key', () => {
    const result = parsed('city:Sample City status:Active');

    expect(result.conditions).toEqual([
      { field: 'address.city', op: 'equals', value: 'Sample City' },
      { field: 'flight.status', op: 'is', value: 'Active' },
    ]);
  });

  test('flight: consumes trailing words that are not a new key', () => {
    const result = parsed('flight:Nov-2026 extra');

    expect(result.conditions).toEqual([{ field: 'flight.id', op: 'contains', value: 'Nov-2026 extra' }]);
    expect(result.text).toBe('');
  });

  test('phone: stays free text so API text search matches all phone fields', () => {
    const result = parsed('phone:414-555-0100');

    expect(result.conditions).toEqual([]);
    expect(result.text).toBe('phone:414-555-0100');
  });

  test('a full text field path uses contains, including address.city', () => {
    const result = parsed('address.city:Sampleville');

    expect(result.conditions).toEqual([{ field: 'address.city', op: 'contains', value: 'Sampleville' }]);
  });

  test('an unknown key stays in the free text', () => {
    const result = parsed('smith widget:blue');

    expect(result.conditions).toEqual([]);
    expect(result.text).toBe('smith widget:blue');
    expect(result.validation.valid).toBe(true);
    expect(built('smith widget:blue')).toEqual({
      ok: true,
      body: { types: ['Veteran', 'Guardian'], text: 'smith widget:blue', limit: 25 },
    });
  });

  test('an invalid enum value stays in the free text', () => {
    const result = parsed('bus:Purple');

    expect(result.conditions).toEqual([]);
    expect(result.text).toBe('bus:Purple');
  });

  test('an empty bus: value stays in the free text', () => {
    const result = parsed('bus:');

    expect(result.conditions).toEqual([]);
    expect(result.text).toBe('bus:');
  });

  test('an empty or non-finite numeric value stays in the free text and never auto-commits as 0', () => {
    const catalog = catalogFixture();
    const empty = parsed('flight.booksOrdered:', catalog);
    expect(empty.conditions).toEqual([]);
    expect(empty.text).toBe('flight.booksOrdered:');

    const spaced = partitionSearchDraft('flight.booksOrdered: ', catalog);
    expect(spaced.conditions).toEqual([]);
    expect(spaced.remainder).toBe('flight.booksOrdered: ');

    const infinite = parsed('flight.booksOrdered:Infinity', catalog);
    expect(infinite.conditions).toEqual([]);
    expect(infinite.text).toBe('flight.booksOrdered:Infinity');
  });

  test('whitespace-only free text is omitted from the built request', () => {
    const result = buildStructuredRequest({ text: '   ' }, catalogFixture());
    expect(result).toEqual({
      ok: true,
      body: { types: ['Veteran', 'Guardian'], limit: 25 },
    });
  });

  test('a bad date stays in the free text and a YYYY-MM-DD date becomes an equals condition', () => {
    const bad = parsed('app_date:2026-13-01');
    expect(bad.conditions).toEqual([]);
    expect(bad.text).toBe('app_date:2026-13-01');

    const slash = parsed('app_date:11/02/2026');
    expect(slash.conditions).toEqual([]);
    expect(slash.text).toBe('app_date:11/02/2026');

    const good = parsed('app_date:2026-11-02');
    expect(good.conditions).toEqual([{ field: 'app_date', op: 'equals', value: '2026-11-02' }]);
    expect(good.text).toBe('');
  });

  test('a full field path keeps its case and an unknown casing stays text', () => {
    expect(parsed('flight.booksOrdered:2').conditions).toEqual([
      { field: 'flight.booksOrdered', op: 'equals', value: 2 },
    ]);
    expect(parsed('flight.booksordered:2').conditions).toEqual([]);
    expect(parsed('flight.booksordered:2').text).toBe('flight.booksordered:2');
  });

  test('a boolean full path posts a boolean and rejects a non-boolean token', () => {
    expect(parsed('flight.waiver:true').conditions).toEqual([{ field: 'flight.waiver', op: 'is', value: true }]);
    expect(parsed('flight.waiver:false').conditions).toEqual([{ field: 'flight.waiver', op: 'is', value: false }]);

    const bad = parsed('flight.waiver:yes');
    expect(bad.conditions).toEqual([]);
    expect(bad.text).toBe('flight.waiver:yes');
  });

  test('the issue example builds the exact structured request', () => {
    const catalog = catalogFixture();
    const input = 'vet smith flight:Nov-2026 bus:Alpha Green';
    const result = parsed(input, catalog);

    expect(result.types).toEqual(['Veteran']);
    expect(result.text).toBe('smith');
    expect(result.validation.valid).toBe(true);
    expect(buildStructuredRequest(result, catalog)).toEqual({
      ok: true,
      body: {
        types: ['Veteran'],
        text: 'smith',
        conditions: [
          { field: 'flight.id', op: 'contains', value: 'Nov-2026' },
          { field: 'flight.bus', op: 'is', value: 'Alpha Green' },
        ],
        limit: 25,
      },
    });
  });

  test('status:Copied is a chip with no type and is plain text once Veteran is selected', () => {
    const open = parsed('status:Copied');
    expect(open.types).toBeUndefined();
    expect(open.conditions).toEqual([{ field: 'flight.status', op: 'is', value: 'Copied' }]);

    const veteran = parsed('vet status:Copied');
    expect(veteran.types).toEqual(['Veteran']);
    expect(veteran.conditions).toEqual([]);
    expect(veteran.text).toBe('status:Copied');
    expect(veteran.validation.valid).toBe(true);
  });

  test('more than 4 free-text words is invalid and is not sent', () => {
    const four = parsed('one two three four');
    expect(four.validation.valid).toBe(true);
    expect(four.text).toBe('one two three four');
    expect(built('one two three four').ok).toBe(true);

    const withKeyword = parsed('vet one two three four');
    expect(withKeyword.types).toEqual(['Veteran']);
    expect(withKeyword.validation.valid).toBe(true);

    const five = parsed('one two three four five');
    expect(five.text).toBe('one two three four five');
    expect(five.validation.valid).toBe(false);
    expect(five.validation.reasons.join(' ')).toMatch(/4/);
    expect(built('one two three four five')).toEqual({
      ok: false,
      reasons: expect.any(Array),
    });
    expect(built('one two three four five').body).toBeUndefined();
    expect(built('vet one two three four five').ok).toBe(false);
  });

  test('more than 200 characters of free text is invalid and is not sent', () => {
    const okText = 'a'.repeat(200);
    expect(parsed(okText).validation.valid).toBe(true);
    expect(built(okText).ok).toBe(true);

    const tooLong = 'b'.repeat(201);
    const result = parsed(tooLong);
    expect(result.text).toBe(tooLong);
    expect(result.validation.valid).toBe(false);
    expect(result.validation.reasons.join(' ')).toMatch(/200/);
    expect(built(tooLong).ok).toBe(false);
    expect(built(tooLong).body).toBeUndefined();
  });

  test('more than 25 conditions is invalid and is not sent', () => {
    const catalog = catalogFixture();
    const conditions = (count) =>
      Array.from({ length: count }, (_, index) => ({
        field: 'flight.id',
        op: 'contains',
        value: `F${index}`,
      }));

    const allowed = buildStructuredRequest({ conditions: conditions(25) }, catalog);
    expect(allowed).toEqual({
      ok: true,
      body: { types: ['Veteran', 'Guardian'], conditions: conditions(25), limit: 25 },
    });

    const blocked = buildStructuredRequest({ conditions: conditions(26) }, catalog);
    expect(blocked.ok).toBe(false);
    expect(blocked.body).toBeUndefined();
    expect(blocked.reasons.join(' ')).toMatch(/25/);
  });

  test('a Guardian-only field with a Veteran type is flagged and not sent', () => {
    const catalog = catalogFixture();
    const typed = parsed('vet flight.training:Main', catalog);

    expect(typed.types).toEqual(['Veteran']);
    expect(typed.text).toBe('');
    expect(typed.conditions).toEqual([{ field: 'flight.training', op: 'is', value: 'Main' }]);
    expect(typed.validation.valid).toBe(false);
    expect(typed.validation.reasons.join(' ')).toMatch(/flight\.training/);
    expect(typed.validation.reasons.join(' ')).toMatch(/Guardian/);
    expect(buildStructuredRequest(typed, catalog).ok).toBe(false);

    const fromDialog = buildStructuredRequest(
      {
        types: ['Veteran'],
        conditions: [{ field: 'flight.training', op: 'is', value: 'Main' }],
      },
      catalog
    );
    expect(fromDialog.ok).toBe(false);
    expect(fromDialog.reasons.join(' ')).toMatch(/Guardian/);

    const guardianOnVeteranField = buildStructuredRequest(
      {
        types: ['Guardian'],
        conditions: [{ field: 'vet_type', op: 'is', value: 'WWII' }],
      },
      catalog
    );
    expect(guardianOnVeteranField.ok).toBe(false);

    const narrowedByServer = buildStructuredRequest(
      {
        conditions: [{ field: 'flight.training', op: 'is', value: 'Main' }],
      },
      catalog
    );
    expect(narrowedByServer).toEqual({
      ok: true,
      body: {
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.training', op: 'is', value: 'Main' }],
        limit: 25,
      },
    });
  });
});

describe('partitionSearchDraft', () => {
  const catalog = catalogFixture();

  test('an exact enum stays typed until a trailing space commits it', () => {
    const open = partitionSearchDraft('smith status:Active', catalog);
    expect(open.conditions).toEqual([]);
    expect(open.remainder).toBe('smith status:Active');

    const committed = partitionSearchDraft('smith status:Active ', catalog);
    expect(committed.conditions).toEqual([{ field: 'flight.status', op: 'is', value: 'Active' }]);
    expect(committed.remainder).toBe('smith');
  });

  test('a trailing space does not finish a text value, and Enter does', () => {
    const spaced = partitionSearchDraft('city:Sampleville ', catalog);
    expect(spaced.conditions).toEqual([]);
    expect(spaced.remainder).toBe('city:Sampleville ');

    const flushed = partitionSearchDraft('city:Sampleville', catalog, { flush: true });
    expect(flushed.conditions).toEqual([{ field: 'address.city', op: 'equals', value: 'Sampleville' }]);
    expect(flushed.remainder).toBe('');
  });

  test('a later known key commits the previous value, including a multi-word city', () => {
    const draft = partitionSearchDraft('city:Sample City status:Active ', catalog);
    expect(draft.conditions).toEqual([
      { field: 'address.city', op: 'equals', value: 'Sample City' },
      { field: 'flight.status', op: 'is', value: 'Active' },
    ]);
    expect(draft.remainder).toBe('');
  });

  test('flight stays open until Enter or a following key', () => {
    expect(partitionSearchDraft('flight:Nov-2026', catalog).conditions).toEqual([]);
    expect(partitionSearchDraft('flight:Nov-2026', catalog, { flush: true }).conditions).toEqual([
      { field: 'flight.id', op: 'contains', value: 'Nov-2026' },
    ]);

    const followed = partitionSearchDraft('flight:Nov-2026 status:Active', catalog);
    expect(followed.conditions).toEqual([{ field: 'flight.id', op: 'contains', value: 'Nov-2026' }]);
    expect(followed.remainder).toBe('status:Active');
  });

  test('a full catalog path commits on Enter and keeps the contains operator', () => {
    const draft = partitionSearchDraft('address.city:Sampleville', catalog, { flush: true });
    expect(draft.conditions).toEqual([{ field: 'address.city', op: 'contains', value: 'Sampleville' }]);
    expect(draft.remainder).toBe('');
  });

  test('a multi-word bus stays open through the space inside the label', () => {
    const partial = partitionSearchDraft('bus:Alpha ', catalog);
    expect(partial.conditions).toEqual([]);
    expect(partial.remainder).toBe('bus:Alpha ');

    const done = partitionSearchDraft('bus:Alpha Green ', catalog);
    expect(done.conditions).toEqual([{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }]);
    expect(done.remainder).toBe('');
  });

  test('an invalid token stays text after a space and after Enter', () => {
    expect(partitionSearchDraft('bus:Purple ', catalog)).toEqual({
      conditions: [],
      remainder: 'bus:Purple ',
    });
    expect(partitionSearchDraft('bus:Purple', catalog, { flush: true })).toEqual({
      conditions: [],
      remainder: 'bus:Purple',
    });
    const unknown = partitionSearchDraft('widget:blue status:Active', catalog);
    expect(unknown.conditions).toEqual([]);
    expect(unknown.remainder).toBe('widget:blue status:Active');
  });

  test('a record-type keyword commits on a trailing space, not while the word is still growing', () => {
    expect(partitionSearchDraft('vet', catalog).types).toBeUndefined();
    expect(partitionSearchDraft('vet', catalog).remainder).toBe('vet');

    const spaced = partitionSearchDraft('vet ', catalog);
    expect(spaced.types).toEqual(['Veteran']);
    expect(spaced.remainder).toBe('');
  });

  test('phone: is never committed', () => {
    const draft = partitionSearchDraft('phone:414-555-0100 ', catalog, { flush: true });
    expect(draft.conditions).toEqual([]);
    expect(draft.remainder).toBe('phone:414-555-0100 ');
  });

  test('the selected record type rejects an enum value that does not apply', () => {
    const veteran = partitionSearchDraft('status:Copied ', catalog, { types: ['Veteran'] });
    expect(veteran.conditions).toEqual([]);
    expect(veteran.remainder).toBe('status:Copied ');

    const guardian = partitionSearchDraft('status:Copied ', catalog, { types: ['Guardian'] });
    expect(guardian.conditions).toEqual([{ field: 'flight.status', op: 'is', value: 'Copied' }]);
  });
});

describe('colon whitespace and case-insensitive keys', () => {
  const catalog = catalogFixture();

  test('a space after the colon still reads the value for aliases and full paths', () => {
    expect(parsed('bus: Alpha Red', catalog).conditions).toEqual([
      { field: 'flight.bus', op: 'is', value: 'Alpha Red' },
    ]);
    expect(parsed('status: Active', catalog).conditions).toEqual([
      { field: 'flight.status', op: 'is', value: 'Active' },
    ]);
    expect(parsed('city: Grafton', catalog).conditions).toEqual([
      { field: 'address.city', op: 'equals', value: 'Grafton' },
    ]);
    expect(parsed('address.city: Grafton', catalog).conditions).toEqual([
      { field: 'address.city', op: 'contains', value: 'Grafton' },
    ]);
  });

  test('enum values and labels match in any case and post the canonical form', () => {
    expect(parsed('bus: alpha red', catalog).conditions).toEqual([
      { field: 'flight.bus', op: 'is', value: 'Alpha Red' },
    ]);
    expect(parsed('bus: ALPHA4', catalog).conditions).toEqual([
      { field: 'flight.bus', op: 'is', value: 'Alpha4' },
    ]);
    expect(parsed('status: active', catalog).conditions).toEqual([
      { field: 'flight.status', op: 'is', value: 'Active' },
    ]);
    expect(parsed('bus: alpha red extra', catalog)).toMatchObject({
      conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Red' }],
      text: 'extra',
    });
  });

  test('bus: Alpha red commits on the space after the color or on Enter', () => {
    const spaced = partitionSearchDraft('bus: Alpha red ', catalog);
    expect(spaced.conditions).toEqual([{ field: 'flight.bus', op: 'is', value: 'Alpha Red' }]);
    expect(spaced.remainder).toBe('');

    const flushed = partitionSearchDraft('bus: Alpha red', catalog, { flush: true });
    expect(flushed.conditions).toEqual([{ field: 'flight.bus', op: 'is', value: 'Alpha Red' }]);
    expect(flushed.remainder).toBe('');
  });

  test('alias keys and Vet match in any case, and an exact catalog path still parses', () => {
    expect(partitionSearchDraft('Vet ', catalog).types).toEqual(['Veteran']);
    expect(parsed('Bus: alpha4', catalog).conditions).toEqual([
      { field: 'flight.bus', op: 'is', value: 'Alpha4' },
    ]);
    expect(parsed('CITY: Grafton', catalog).conditions).toEqual([
      { field: 'address.city', op: 'equals', value: 'Grafton' },
    ]);
    expect(parsed('Flight:Nov-2026', catalog).conditions).toEqual([
      { field: 'flight.id', op: 'contains', value: 'Nov-2026' },
    ]);
    expect(parsed('address.city: Grafton', catalog).conditions).toEqual([
      { field: 'address.city', op: 'contains', value: 'Grafton' },
    ]);
  });

  test('a space after the colon does not absorb the next key', () => {
    const bus = parsed('bus: alpha status: active', catalog);
    expect(bus.conditions).toEqual([{ field: 'flight.status', op: 'is', value: 'Active' }]);
    expect(bus.text).toBe('bus: alpha');

    const city = parsed('city: Grafton status: Active', catalog);
    expect(city.conditions).toEqual([
      { field: 'address.city', op: 'equals', value: 'Grafton' },
      { field: 'flight.status', op: 'is', value: 'Active' },
    ]);
    expect(city.text).toBe('');
  });

  test('a partial bus color stays typed when there is a space after the colon', () => {
    const draft = partitionSearchDraft('bus: Alpha ', catalog);

    expect(draft.conditions).toEqual([]);
    expect(draft.remainder).toBe('bus: Alpha ');
  });

  test('a lowercase status still has to be valid for the selected record type', () => {
    const veteran = partitionSearchDraft('status:copied ', catalog, { types: ['Veteran'] });
    expect(veteran.conditions).toEqual([]);
    expect(veteran.remainder).toBe('status:copied ');

    const guardian = partitionSearchDraft('status:copied ', catalog, { types: ['Guardian'] });
    expect(guardian.conditions).toEqual([{ field: 'flight.status', op: 'is', value: 'Copied' }]);
  });
});

describe('shapeCondition', () => {
  test('between becomes a [min, max] pair of numbers or date strings', () => {
    expect(shapeCondition(catalogField('flight.booksOrdered'), { op: 'between', value: '1', valueTo: '4' })).toEqual({
      field: 'flight.booksOrdered',
      op: 'between',
      value: [1, 4],
    });

    expect(
      shapeCondition(catalogField('app_date'), {
        op: 'between',
        value: '2020-01-01',
        valueTo: '2020-12-31',
      })
    ).toEqual({
      field: 'app_date',
      op: 'between',
      value: ['2020-01-01', '2020-12-31'],
    });
  });

  test('numbers are JSON numbers and booleans are booleans', () => {
    expect(shapeCondition(catalogField('flight.booksOrdered'), { op: 'equals', value: '2' })).toEqual({
      field: 'flight.booksOrdered',
      op: 'equals',
      value: 2,
    });

    expect(shapeCondition(catalogField('flight.waiver'), { op: 'is', value: 'true' }).value).toBe(true);
    expect(shapeCondition(catalogField('flight.waiver'), { op: 'is_not', value: false }).value).toBe(false);
  });

  test('empty operators carry no value', () => {
    const empty = shapeCondition(catalogField('flight.id'), { op: 'is_empty', value: 'None' });
    expect(empty).toEqual({ field: 'flight.id', op: 'is_empty' });
    expect(empty).not.toHaveProperty('value');

    const notEmpty = shapeCondition(catalogField('flight.id'), { op: 'is_not_empty', value: 'kept' });
    expect(notEmpty).toEqual({ field: 'flight.id', op: 'is_not_empty' });
    expect(notEmpty).not.toHaveProperty('value');
  });

  test('an enum multi-select is an array and a single value stays a string', () => {
    expect(shapeCondition(catalogField('vet_type'), { op: 'is', value: ['WWII', 'Korea'] })).toEqual({
      field: 'vet_type',
      op: 'is',
      value: ['WWII', 'Korea'],
    });

    expect(shapeCondition(catalogField('flight.status'), { op: 'is', value: 'Active' }).value).toBe('Active');
  });
});

describe('validateSavedSearch', () => {
  function saved(query, catalogVersion = 'fixture-catalog-version') {
    return {
      name: 'Example search',
      text: '',
      query,
      selector: null,
      catalogVersion,
      savedAt: '2026-01-01T00:00:00.000Z',
    };
  }

  test('an unchanged catalog accepts a saved search', () => {
    const result = validateSavedSearch(saved(SEEDED_SEARCHES[0].query), catalogFixture());

    expect(result).toMatchObject({ valid: true, needsUpdate: false });
  });

  test('a removed field needs an update and names the field', () => {
    const result = validateSavedSearch(
      saved({
        types: ['Veteran'],
        conditions: [{ field: 'flight.does_not_exist', op: 'is', value: 'Active' }],
        limit: 25,
      }),
      catalogFixture()
    );

    expect(result.valid).toBe(false);
    expect(result.needsUpdate).toBe(true);
    expect(result.reason).toEqual(expect.stringContaining('flight.does_not_exist'));
  });

  test('a disallowed operator needs an update and names the operator', () => {
    const result = validateSavedSearch(
      saved({
        types: ['Veteran'],
        conditions: [{ field: 'flight.status', op: 'contains', value: 'Active' }],
        limit: 25,
      }),
      catalogFixture()
    );

    expect(result.needsUpdate).toBe(true);
    expect(result.reason).toEqual(expect.stringContaining('contains'));
  });

  test('a removed enum option needs an update and names the option', () => {
    const catalog = catalogFixture();
    const status = catalog.fields.find((entry) => entry.field === 'flight.status');
    status.options = status.options.filter((option) => option.value !== 'Active');
    status.optionsByRecordType.Veteran = status.optionsByRecordType.Veteran.filter(
      (option) => option.value !== 'Active'
    );
    status.optionsByRecordType.Guardian = status.optionsByRecordType.Guardian.filter(
      (option) => option.value !== 'Active'
    );

    const result = validateSavedSearch(
      saved({
        types: ['Veteran'],
        conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
        limit: 25,
      }),
      catalog
    );

    expect(result.needsUpdate).toBe(true);
    expect(result.reason).toEqual(expect.stringContaining('Active'));
  });

  test('a removed option inside an enum array needs an update', () => {
    const catalog = catalogFixture();
    const vetType = catalog.fields.find((entry) => entry.field === 'vet_type');
    vetType.options = vetType.options.filter((option) => option.value !== 'Korea');

    const result = validateSavedSearch(saved(SEEDED_SEARCHES[1].query), catalog);

    expect(result.needsUpdate).toBe(true);
    expect(result.reason).toEqual(expect.stringContaining('Korea'));
  });

  test('an option that is not valid for the selected record type needs an update', () => {
    const result = validateSavedSearch(
      saved({
        types: ['Veteran'],
        conditions: [{ field: 'flight.status', op: 'is', value: 'Copied' }],
        limit: 25,
      }),
      catalogFixture()
    );

    expect(result.needsUpdate).toBe(true);
    expect(result.reason).toEqual(expect.stringContaining('Copied'));
  });

  test('a catalog version change alone stays valid', () => {
    const result = validateSavedSearch(saved(SEEDED_SEARCHES[0].query, 'some-other-version'), catalogFixture());

    expect(result).toMatchObject({ valid: true, needsUpdate: false });
  });

  test('omitted types do not fail a record-type-specific field', () => {
    const result = validateSavedSearch(
      saved({
        conditions: [{ field: 'flight.training', op: 'is', value: 'Main' }],
        limit: 25,
      }),
      catalogFixture()
    );

    expect(result).toMatchObject({ valid: true, needsUpdate: false });
  });

  test('an enum color label passes validation and an unknown label needs an update', () => {
    const valid = validateSavedSearch(
      saved({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }],
        limit: 25,
      }),
      catalogFixture()
    );
    expect(valid).toMatchObject({ valid: true, needsUpdate: false });

    const invalid = validateSavedSearch(
      saved({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Purple' }],
        limit: 25,
      }),
      catalogFixture()
    );
    expect(invalid.needsUpdate).toBe(true);
    expect(invalid.reason).toEqual(expect.stringContaining('Alpha Purple'));
  });

  test('a field incompatible with the saved record type needs an update', () => {
    const result = validateSavedSearch(
      saved({
        types: ['Veteran'],
        conditions: [{ field: 'flight.training', op: 'is', value: 'Main' }],
        limit: 25,
      }),
      catalogFixture()
    );

    expect(result.valid).toBe(false);
    expect(result.needsUpdate).toBe(true);
    expect(result.reason).toEqual(expect.stringContaining('flight.training'));
  });
});

describe('formatConditionChipLabel', () => {
  const catalog = catalogFixture();

  test('distinguishes is_not, before, after, starts_with, and wildcard operators', () => {
    expect(
      formatConditionChipLabel({ field: 'flight.status', op: 'is_not', value: 'Deceased' }, catalog)
    ).toBe('Status: is not Deceased');
    expect(
      formatConditionChipLabel({ field: 'flight.bus', op: 'is_not', value: 'Alpha4' }, catalog)
    ).toBe('Bus: is not Alpha Green');
    expect(
      formatConditionChipLabel({ field: 'app_date', op: 'before', value: '2025-01-01' }, catalog)
    ).toBe('Application date: before 2025-01-01');
    expect(
      formatConditionChipLabel({ field: 'app_date', op: 'after', value: '2025-01-01' }, catalog)
    ).toBe('Application date: after 2025-01-01');
    expect(
      formatConditionChipLabel({ field: 'address.city', op: 'starts_with', value: 'Mil' }, catalog)
    ).toBe('City: starts with Mil');
    expect(
      formatConditionChipLabel({ field: 'address.city', op: 'wildcard', value: '*mil*' }, catalog)
    ).toBe('City: matches *mil*');
  });

  test('formats enum arrays with comma-space separation and color labels', () => {
    expect(
      formatConditionChipLabel({ field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] }, catalog)
    ).toBe('Veteran type: WWII, Korea');
    expect(
      formatConditionChipLabel({ field: 'flight.bus', op: 'is', value: ['Alpha4', 'Bravo5'] }, catalog)
    ).toBe('Bus: Alpha Green, Bravo Gold');
  });

  test('handles malformed between values without throwing', () => {
    expect(() =>
      formatConditionChipLabel({ field: 'app_date', op: 'between', value: null }, catalog)
    ).not.toThrow();
  });
});
