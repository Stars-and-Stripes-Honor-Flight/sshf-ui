/** @jest-environment node */

import { isNavItemActive } from '@/lib/is-nav-item-active';

describe('isNavItemActive', () => {
  test('activates Dashboard only on exact home path', () => {
    const homeItem = { href: '/', matcher: { type: 'equals', href: '/' } };

    expect(isNavItemActive({ ...homeItem, pathname: '/' })).toBe(true);
    expect(isNavItemActive({ ...homeItem, pathname: '/search' })).toBe(false);
    expect(isNavItemActive({ ...homeItem, pathname: '/flights' })).toBe(false);
    expect(isNavItemActive({ ...homeItem, pathname: '/veterans' })).toBe(false);
  });

  test('does not treat startsWith / as active on every route', () => {
    const badMatcher = { href: '/', matcher: { type: 'startsWith', href: '/' } };

    expect(isNavItemActive({ ...badMatcher, pathname: '/' })).toBe(true);
    expect(isNavItemActive({ ...badMatcher, pathname: '/search' })).toBe(true);
  });
});