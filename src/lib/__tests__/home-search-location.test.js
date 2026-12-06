import { paths } from '@/paths';

import { decodeHomeSearchState, encodeHomeSearchState, homeSearchPath } from '../home-search-location';

const condition = { field: 'flight.status', op: 'is', value: 'Active' };

describe('home search location', () => {
  test('a blank search stays on the home path', () => {
    expect(encodeHomeSearchState({ text: '', conditions: [], trail: [undefined], index: 0 })).toBeNull();
    expect(homeSearchPath({ text: '', conditions: [] })).toBe(paths.home);
  });

  test('round-trips text, record type, conditions, and the results page', () => {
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

    const encoded = encodeHomeSearchState(state);
    expect(decodeHomeSearchState(encoded)).toEqual({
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
    expect(homeSearchPath(state)).toBe(`${paths.home}?q=${encodeURIComponent(encoded)}`);
  });

  test('page one does not store a bookmark', () => {
    const encoded = encodeHomeSearchState({
      text: 'smith',
      conditions: [],
      request: { text: 'smith', limit: 25 },
      trail: [undefined],
      index: 0,
    });
    const decoded = decodeHomeSearchState(encoded);

    expect(decoded.request).toEqual({ text: 'smith', limit: 25 });
    expect(decoded.index).toBe(0);
    expect(decoded.trail).toEqual([undefined]);
  });

  test('a request bookmark is not stored twice', () => {
    const decoded = decodeHomeSearchState(encodeHomeSearchState({
      text: 'smith',
      conditions: [],
      request: { text: 'smith', limit: 25, bookmark: 'bookmark-page-2' },
      trail: [undefined, 'bookmark-page-2'],
      index: 1,
    }));

    expect(decoded.request).toEqual({ text: 'smith', limit: 25 });
    expect(decoded.trail[1]).toBe('bookmark-page-2');
  });

  test('invalid query text does not restore', () => {
    expect(decodeHomeSearchState('')).toBeNull();
    expect(decodeHomeSearchState('not-json')).toBeNull();
    expect(decodeHomeSearchState('[]')).toBeNull();
    expect(decodeHomeSearchState('null')).toBeNull();
  });
});
