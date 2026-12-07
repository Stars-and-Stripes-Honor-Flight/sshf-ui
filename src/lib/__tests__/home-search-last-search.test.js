import { HOME_SEARCH_RESULTS_CACHE_KEY } from '../home-search-results-cache';
import {
  HOME_SEARCH_LAST_KEY,
  clearLastHomeSearch,
  readLastHomeSearch,
  serializeHomeSearch,
  writeLastHomeSearch,
} from '../home-search-last-search';

const condition = { field: 'flight.status', op: 'is', value: 'Active' };

describe('home search last search', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  test('a blank search is not stored', () => {
    expect(serializeHomeSearch({ text: '', conditions: [], trail: [undefined], index: 0 })).toBeNull();
    writeLastHomeSearch({ text: '', conditions: [] });
    expect(readLastHomeSearch()).toBeNull();
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(localStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
  });

  test('round-trips text, record type, conditions, the request, and the page', () => {
    const state = {
      text: 'smith',
      types: ['Veteran'],
      conditions: [condition],
      request: {
        text: 'smith',
        types: ['Veteran'],
        conditions: [condition],
        limit: 25,
      },
      trail: [undefined, 'bookmark-page-2'],
      index: 1,
    };

    writeLastHomeSearch(state);
    const saved = readLastHomeSearch();

    expect(saved).toEqual({
      text: 'smith',
      types: ['Veteran'],
      conditions: [condition],
      request: {
        text: 'smith',
        types: ['Veteran'],
        conditions: [condition],
        limit: 25,
      },
      trail: [undefined, 'bookmark-page-2'],
      index: 1,
    });
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBe(serializeHomeSearch(state));
    expect(serializeHomeSearch(saved)).toBe(serializeHomeSearch(state));
    expect(localStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
  });

  test('page one does not store a bookmark', () => {
    writeLastHomeSearch({
      text: 'smith',
      conditions: [],
      request: { text: 'smith', limit: 25 },
      trail: [undefined],
      index: 0,
    });
    const saved = readLastHomeSearch();

    expect(saved.request).toEqual({ text: 'smith', limit: 25 });
    expect(saved.index).toBe(0);
    expect(saved.trail).toEqual([undefined]);
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).not.toMatch(/bookmark/);
  });

  test('a request bookmark is not stored twice', () => {
    writeLastHomeSearch({
      text: 'smith',
      conditions: [],
      request: { text: 'smith', limit: 25, bookmark: 'bookmark-page-2' },
      trail: [undefined, 'bookmark-page-2'],
      index: 1,
    });
    const saved = readLastHomeSearch();

    expect(saved.request).toEqual({ text: 'smith', limit: 25 });
    expect(saved.trail[1]).toBe('bookmark-page-2');
  });

  test('invalid stored text does not restore', () => {
    for (const raw of ['', 'not-json', '[]', 'null', '42']) {
      sessionStorage.setItem(HOME_SEARCH_LAST_KEY, raw);
      expect(readLastHomeSearch()).toBeNull();
    }
  });

  test('an index past the trail resets to the first page', () => {
    sessionStorage.setItem(
      HOME_SEARCH_LAST_KEY,
      JSON.stringify({
        text: 'smith',
        trail: [null, 'bookmark-page-2'],
        index: 5,
      })
    );

    expect(readLastHomeSearch()).toMatchObject({
      text: 'smith',
      index: 0,
      trail: [undefined, 'bookmark-page-2'],
    });
  });

  test('uses its own sessionStorage key, never localStorage', () => {
    writeLastHomeSearch({
      text: 'smith',
      conditions: [],
      request: { text: 'smith', limit: 25 },
    });

    expect(HOME_SEARCH_LAST_KEY).toBe('sshf-home-search-last');
    expect(HOME_SEARCH_LAST_KEY).not.toBe(HOME_SEARCH_RESULTS_CACHE_KEY);
    expect(HOME_SEARCH_LAST_KEY).not.toBe('sshf-saved-home-searches');
    expect(HOME_SEARCH_LAST_KEY).not.toBe('sshf-home-searches-seeded');
    expect(HOME_SEARCH_LAST_KEY).not.toBe('sshf-last-mango-query');
    expect(HOME_SEARCH_LAST_KEY).not.toBe('sshf-saved-mango-queries');
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toEqual(expect.any(String));
    expect(localStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  test('a sessionStorage write failure does not throw', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    expect(() =>
      writeLastHomeSearch({
        text: 'smith',
        conditions: [],
        request: { text: 'smith', limit: 25 },
      })
    ).not.toThrow();
    expect(readLastHomeSearch()).toBeNull();

    setItem.mockRestore();
    error.mockRestore();
  });

  test('a sessionStorage read failure returns null', () => {
    sessionStorage.setItem(HOME_SEARCH_LAST_KEY, '{"text":"smith"}');
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(readLastHomeSearch()).toBeNull();

    getItem.mockRestore();
    error.mockRestore();
  });

  test('clear removes the stored search', () => {
    writeLastHomeSearch({
      text: 'smith',
      conditions: [],
      request: { text: 'smith', limit: 25 },
    });
    clearLastHomeSearch();
    expect(readLastHomeSearch()).toBeNull();
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(() => clearLastHomeSearch()).not.toThrow();
  });
});
