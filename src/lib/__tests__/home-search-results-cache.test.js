import {
  HOME_SEARCH_RESULTS_CACHE_KEY,
  clearHomeSearchResults,
  readHomeSearchResults,
  writeHomeSearchResults,
} from '../home-search-results-cache';

const page = {
  rows: [{ id: 'vet-100', type: 'Veteran', name: 'Example Veteran' }],
  trail: [undefined, 'bookmark-page-2'],
  index: 1,
  responseBookmark: 'bookmark-page-3',
};

describe('home search results cache', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  test('returns the page only when the key matches exactly', () => {
    writeHomeSearchResults('search-key', page);

    expect(readHomeSearchResults('search-key')).toEqual({
      rows: page.rows,
      trail: [undefined, 'bookmark-page-2'],
      index: 1,
      responseBookmark: 'bookmark-page-3',
    });
    expect(readHomeSearchResults('other-key')).toBeNull();
    expect(readHomeSearchResults('')).toBeNull();
    expect(readHomeSearchResults(null)).toBeNull();
  });

  test('a stored URL q field is not the cache key', () => {
    sessionStorage.setItem(
      HOME_SEARCH_RESULTS_CACHE_KEY,
      JSON.stringify({
        q: 'search-key',
        rows: page.rows,
        trail: [null],
        index: 0,
        responseBookmark: null,
      })
    );

    expect(readHomeSearchResults('search-key')).toBeNull();
  });

  test('a new write replaces the single entry and stays out of localStorage', () => {
    writeHomeSearchResults('first', page);
    writeHomeSearchResults('second', {
      rows: [{ id: 'gdn-200', type: 'Guardian', name: 'Example Guardian' }],
      trail: [undefined],
      index: 0,
      responseBookmark: null,
    });

    const stored = JSON.parse(sessionStorage.getItem(HOME_SEARCH_RESULTS_CACHE_KEY));
    expect(stored.key).toBe('second');
    expect(stored.rows).toEqual([{ id: 'gdn-200', type: 'Guardian', name: 'Example Guardian' }]);
    expect(Object.keys(stored)).toEqual(['key', 'rows', 'trail', 'index', 'responseBookmark']);
    expect(readHomeSearchResults('first')).toBeNull();
    expect(localStorage.getItem(HOME_SEARCH_RESULTS_CACHE_KEY)).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(1);
  });

  test('corrupt JSON returns null', () => {
    sessionStorage.setItem(HOME_SEARCH_RESULTS_CACHE_KEY, '{nope');
    expect(readHomeSearchResults('search-key')).toBeNull();
  });

  test('a storage failure does not throw', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => writeHomeSearchResults('search-key', page)).not.toThrow();
    setItem.mockRestore();

    const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readHomeSearchResults('search-key')).toBeNull();
    getItem.mockRestore();

    const removeItem = jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => clearHomeSearchResults()).not.toThrow();
    removeItem.mockRestore();
  });

  test('clear removes the cached page', () => {
    writeHomeSearchResults('search-key', page);
    clearHomeSearchResults();
    expect(sessionStorage.getItem(HOME_SEARCH_RESULTS_CACHE_KEY)).toBeNull();
    expect(readHomeSearchResults('search-key')).toBeNull();
  });
});
