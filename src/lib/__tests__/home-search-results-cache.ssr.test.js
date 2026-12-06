/**
 * @jest-environment node
 *
 * jsdom defines window as a non-configurable getter, so tests cannot delete it.
 * The node environment is the SSR case: window is absent.
 */

import {
  clearHomeSearchResults,
  readHomeSearchResults,
  writeHomeSearchResults,
} from '../home-search-results-cache';

describe('home search results cache SSR safety', () => {
  it('does not touch storage when window is undefined', () => {
    expect(typeof window).toBe('undefined');
    expect(readHomeSearchResults('search-key')).toBeNull();
    expect(() =>
      writeHomeSearchResults('search-key', {
        rows: [],
        trail: [undefined],
        index: 0,
        responseBookmark: null,
      })
    ).not.toThrow();
    expect(() => clearHomeSearchResults()).not.toThrow();
    expect(readHomeSearchResults('search-key')).toBeNull();
  });
});
