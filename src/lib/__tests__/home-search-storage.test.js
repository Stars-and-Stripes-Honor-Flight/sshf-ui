import { catalogFixture, SEEDED_SEARCHES } from '@/test/home-search-fixtures';

import { validateSavedSearch } from '../home-search-parse';
import {
  deleteSearch,
  getSavedSearches,
  getSeedSearches,
  initializeSearchesIfEmpty,
  saveSearch,
} from '../home-search-storage';

const KEY = 'sshf-saved-home-searches';
const FLAG = 'sshf-home-searches-seeded';

function exampleRecord(overrides = {}) {
  return {
    text: 'smith',
    query: { text: 'smith', limit: 25 },
    selector: { type: 'Veteran' },
    catalogVersion: 'fixture-catalog-version',
    ...overrides,
  };
}

describe('home-search-storage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('getSavedSearches', () => {
    it('returns an empty array when storage is empty', () => {
      expect(getSavedSearches()).toEqual([]);
    });

    it('returns searches stored in localStorage', () => {
      const searches = [
        {
          name: 'Example',
          text: 'smith',
          query: { text: 'smith', limit: 25 },
          selector: null,
          catalogVersion: null,
          savedAt: '2026-01-01T00:00:00.000Z',
        },
      ];
      localStorage.setItem(KEY, JSON.stringify(searches));

      expect(getSavedSearches()).toEqual(searches);
    });

    it('falls back to sessionStorage when localStorage getItem throws', () => {
      const searches = [
        {
          name: 'Example',
          text: '',
          query: { limit: 25 },
          selector: null,
          catalogVersion: null,
          savedAt: '2026-01-01T00:00:00.000Z',
        },
      ];
      sessionStorage.setItem(KEY, JSON.stringify(searches));

      const mockGetItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
        throw new Error('Quota exceeded');
      });

      expect(getSavedSearches()).toEqual(searches);

      mockGetItem.mockRestore();
    });

    it('returns an empty array when the stored JSON is corrupt', () => {
      localStorage.setItem(KEY, '{');

      expect(getSavedSearches()).toEqual([]);
    });

    it('returns an empty array when stored JSON is not an array and saveSearch recovers', () => {
      localStorage.setItem(KEY, '{"not":"an-array"}');

      expect(getSavedSearches()).toEqual([]);
      expect(() => saveSearch('Recovered', exampleRecord())).not.toThrow();
      expect(getSavedSearches().map((search) => search.name)).toEqual(['Recovered']);
    });
  });

  describe('saveSearch', () => {
    it('saves a new search to localStorage', () => {
      saveSearch('Example', exampleRecord());

      const saved = JSON.parse(localStorage.getItem(KEY));
      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatchObject({
        name: 'Example',
        text: 'smith',
        query: { text: 'smith', limit: 25 },
        selector: { type: 'Veteran' },
        catalogVersion: 'fixture-catalog-version',
      });
      expect(saved[0].savedAt).toEqual(expect.any(String));
    });

    it('updates an existing search with the same name', () => {
      saveSearch('Example', exampleRecord());
      saveSearch(
        'Example',
        exampleRecord({
          text: 'blair',
          query: { text: 'blair', limit: 10 },
          selector: { type: 'Guardian' },
          catalogVersion: 'next-version',
        })
      );

      const saved = JSON.parse(localStorage.getItem(KEY));
      expect(saved).toHaveLength(1);
      expect(saved[0].text).toBe('blair');
      expect(saved[0].query).toEqual({ text: 'blair', limit: 10 });
      expect(saved[0].selector).toEqual({ type: 'Guardian' });
      expect(saved[0].catalogVersion).toBe('next-version');
    });

    it('never stores result rows', () => {
      saveSearch(
        'Example',
        exampleRecord({
          rows: [{ id: 'vet-100', name: 'Alex Example', phone: '414-555-0100' }],
        })
      );

      const raw = localStorage.getItem(KEY);
      expect(raw).not.toContain('Alex Example');
      expect(raw).not.toContain('414-555-0100');
      expect(raw).not.toContain('vet-100');

      const saved = getSavedSearches();
      expect(saved[0].rows).toBeUndefined();
      expect(saved[0]).toMatchObject({
        name: 'Example',
        text: 'smith',
        query: { text: 'smith', limit: 25 },
        selector: { type: 'Veteran' },
        catalogVersion: 'fixture-catalog-version',
      });
    });

    it('falls back to sessionStorage when localStorage setItem throws', () => {
      const mockSetItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
        throw new Error('Quota exceeded');
      });

      saveSearch('Example', exampleRecord({ text: 'blair', query: { text: 'blair', limit: 25 } }));

      const saved = JSON.parse(sessionStorage.getItem(KEY));
      expect(saved).toBeDefined();
      expect(saved[0].name).toBe('Example');
      expect(saved[0].text).toBe('blair');

      mockSetItem.mockRestore();
    });

    it('persists originalQuestion alongside query, selector, and catalogVersion and still omits rows', () => {
      saveSearch(
        'Ask AI saved',
        exampleRecord({
          originalQuestion: 'veterans from Sample City without a jacket',
          rows: [{ id: 'vet-100', name: 'Alex Example', phone: '414-555-0100' }],
        })
      );

      const raw = localStorage.getItem(KEY);
      expect(raw).not.toContain('Alex Example');
      expect(raw).not.toContain('414-555-0100');
      expect(raw).not.toContain('vet-100');

      const saved = getSavedSearches();
      expect(saved[0].rows).toBeUndefined();
      expect(saved[0]).toMatchObject({
        name: 'Ask AI saved',
        originalQuestion: 'veterans from Sample City without a jacket',
        text: 'smith',
        query: { text: 'smith', limit: 25 },
        selector: { type: 'Veteran' },
        catalogVersion: 'fixture-catalog-version',
      });
    });
  });

  describe('deleteSearch', () => {
    it('removes a search by name', () => {
      saveSearch('First', exampleRecord());
      saveSearch('Second', exampleRecord({ text: 'blair' }));

      deleteSearch('First');

      const saved = getSavedSearches();
      expect(saved).toHaveLength(1);
      expect(saved[0].name).toBe('Second');
    });

    it('keeps the list when the name does not exist', () => {
      saveSearch('First', exampleRecord());

      deleteSearch('Missing');

      const saved = getSavedSearches();
      expect(saved).toHaveLength(1);
      expect(saved[0].name).toBe('First');
    });
  });

  describe('seeding', () => {
    it('writes the four seeds and the seeded flag on the first empty init', () => {
      const searches = initializeSearchesIfEmpty();

      expect(searches).toHaveLength(4);
      expect(searches.map((search) => search.name)).toEqual(SEEDED_SEARCHES.map((search) => search.name));
      searches.forEach((search, index) => {
        expect(search.query).toEqual(SEEDED_SEARCHES[index].query);
        expect(search.text).toBe('');
        expect(search.selector).toBeNull();
        expect(search.catalogVersion).toBeNull();
        expect(search.savedAt).toEqual(expect.any(String));
      });

      const stored = JSON.parse(localStorage.getItem(KEY));
      expect(stored).toHaveLength(4);
      expect(localStorage.getItem(FLAG)).toBe('1');
      expect(sessionStorage.getItem(FLAG)).toBeNull();
    });

    it('does not duplicate seeds on a second init', () => {
      initializeSearchesIfEmpty();
      const again = initializeSearchesIfEmpty();

      expect(again).toHaveLength(4);
      expect(JSON.parse(localStorage.getItem(KEY))).toHaveLength(4);
      expect(localStorage.getItem(FLAG)).toBe('1');
    });

    it('does not restore a deleted seed', () => {
      initializeSearchesIfEmpty();
      deleteSearch('Active guardians not yet paired');

      const again = initializeSearchesIfEmpty();

      expect(again).toHaveLength(3);
      expect(again.map((search) => search.name)).not.toContain('Active guardians not yet paired');
    });

    it('does not restore seeds after the user deletes all of them', () => {
      initializeSearchesIfEmpty();
      for (const search of getSavedSearches()) {
        deleteSearch(search.name);
      }

      expect(getSavedSearches()).toEqual([]);
      expect(initializeSearchesIfEmpty()).toEqual([]);
      expect(getSavedSearches()).toEqual([]);
      expect(localStorage.getItem(FLAG)).toBe('1');
    });

    it('sets the flag and adds no seeds when searches already exist', () => {
      saveSearch('Custom search', exampleRecord({ text: 'custom', query: { text: 'custom', limit: 25 } }));
      localStorage.removeItem(FLAG);

      const searches = initializeSearchesIfEmpty();

      expect(searches.map((search) => search.name)).toEqual(['Custom search']);
      expect(localStorage.getItem(FLAG)).toBe('1');
    });

    it('writes seeds and the flag to sessionStorage when localStorage setItem throws', () => {
      const setItem = Storage.prototype.setItem;
      const mockSetItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function failLocal(key, value) {
        if (this === window.localStorage) {
          throw new Error('Quota exceeded');
        }
        return setItem.call(this, key, value);
      });

      const searches = initializeSearchesIfEmpty();
      initializeSearchesIfEmpty();

      expect(searches).toHaveLength(4);
      expect(JSON.parse(sessionStorage.getItem(KEY))).toHaveLength(4);
      expect(sessionStorage.getItem(FLAG)).toBe('1');
      expect(localStorage.getItem(KEY)).toBeNull();
      expect(localStorage.getItem(FLAG)).toBeNull();
      expect(getSavedSearches()).toHaveLength(4);

      mockSetItem.mockRestore();
    });

    it('returns an empty list and writes nothing when both storages throw', () => {
      const mockSetItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Quota exceeded');
      });

      expect(initializeSearchesIfEmpty()).toEqual([]);
      expect(localStorage.getItem(KEY)).toBeNull();
      expect(localStorage.getItem(FLAG)).toBeNull();
      expect(sessionStorage.getItem(KEY)).toBeNull();
      expect(sessionStorage.getItem(FLAG)).toBeNull();

      mockSetItem.mockRestore();
    });

    it('persists originalQuestion alongside query, selector, and catalogVersion and still omits rows', () => {
      saveSearch(
        'Ask AI saved',
        exampleRecord({
          originalQuestion: 'veterans from Sample City without a jacket',
          rows: [{ id: 'vet-100', name: 'Alex Example', phone: '414-555-0100' }],
        })
      );

      const raw = localStorage.getItem(KEY);
      expect(raw).not.toContain('Alex Example');
      expect(raw).not.toContain('414-555-0100');
      expect(raw).not.toContain('vet-100');

      const saved = getSavedSearches();
      expect(saved[0].rows).toBeUndefined();
      expect(saved[0]).toMatchObject({
        name: 'Ask AI saved',
        originalQuestion: 'veterans from Sample City without a jacket',
        text: 'smith',
        query: { text: 'smith', limit: 25 },
        selector: { type: 'Veteran' },
        catalogVersion: 'fixture-catalog-version',
      });
    });
  });

  describe('seed content', () => {
    it('matches the plan JSON and passes validateSavedSearch', () => {
      const catalog = catalogFixture();
      const seeds = getSeedSearches();

      expect(seeds).toHaveLength(4);
      seeds.forEach((seed, index) => {
        expect(seed.name).toBe(SEEDED_SEARCHES[index].name);
        expect(seed.query).toEqual(SEEDED_SEARCHES[index].query);
        expect(seed.text).toBe('');
        expect(seed.selector).toBeNull();
        expect(seed.catalogVersion).toBeNull();
        expect(validateSavedSearch(seed, catalog)).toMatchObject({ valid: true, needsUpdate: false });
      });
    });
  });
});
