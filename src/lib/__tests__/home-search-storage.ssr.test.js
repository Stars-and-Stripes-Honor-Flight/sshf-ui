/**
 * @jest-environment node
 *
 * jsdom defines window as a non-configurable getter, so tests cannot delete it.
 * The node environment is the SSR case: window is absent.
 */

import { getSavedSearches, initializeSearchesIfEmpty } from '../home-search-storage';

describe('home-search-storage SSR safety', () => {
  it('returns empty results when window is undefined', () => {
    expect(typeof window).toBe('undefined');
    expect(getSavedSearches()).toEqual([]);
    expect(initializeSearchesIfEmpty()).toEqual([]);
  });
});
