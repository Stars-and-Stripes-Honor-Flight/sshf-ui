/**
 * @jest-environment node
 *
 * jsdom defines window as a non-configurable getter, so tests cannot delete it.
 * The node environment is the SSR case: window is absent.
 */

import {
  clearLastHomeSearch,
  readLastHomeSearch,
  writeLastHomeSearch,
} from '../home-search-last-search';

describe('home search last search SSR safety', () => {
  it('does nothing when window is undefined', () => {
    expect(typeof window).toBe('undefined');
    expect(readLastHomeSearch()).toBeNull();
    expect(() =>
      writeLastHomeSearch({
        text: 'smith',
        conditions: [],
        request: { text: 'smith', limit: 25 },
      })
    ).not.toThrow();
    expect(() => clearLastHomeSearch()).not.toThrow();
    expect(readLastHomeSearch()).toBeNull();
  });
});
