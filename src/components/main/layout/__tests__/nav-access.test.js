/** @jest-environment node */

import { layoutConfig } from '../config';
import { getNavItemsForAccess, getVisibleNavItems } from '../nav-access';
import { PERMISSIONS } from '@/lib/auth/permissions';

/**
 * #323: the sidebar is a flat list. Settings is not a nav item (sign-out is
 * in the avatar menu). Create actions are not nav items. Exports is not a
 * separate group; Reports is the one export destination.
 */
const READ_HREFS = [
  '/',
  '/search',
  '/search-flights',
  '/waitlist',
  '/activity',
  '/reports',
  '/tools/query',
];

const FULL_HREFS = [
  '/',
  '/search',
  '/search-flights',
  '/waitlist',
  '/review/applications',
  '/activity',
  '/reports',
  '/tools/query',
];

function walk(nodes, acc = []) {
  for (const node of nodes ?? []) {
    acc.push(node);
    walk(node.items, acc);
  }
  return acc;
}

function linkHrefs(nodes) {
  return walk(nodes)
    .filter((node) => node.href)
    .map((node) => node.href);
}

function canAll() {
  return true;
}

function canOnly(...allowed) {
  return (permission) => allowed.includes(permission);
}

describe('getNavItemsForAccess', () => {
  test('returns the flat primary destinations when every permission is granted', () => {
    const filtered = getNavItemsForAccess(layoutConfig.navItems, canAll);

    expect(linkHrefs(filtered)).toEqual(FULL_HREFS);
    expect(walk(filtered).some((node) => node.title === 'Settings' || node.key === 'settings')).toBe(false);
    expect(linkHrefs(filtered).some((href) => href.startsWith('/exports') || href.endsWith('/create'))).toBe(false);
  });

  test('returns no nav items when the user has no permissions', () => {
    const filtered = getNavItemsForAccess(layoutConfig.navItems, canOnly());

    expect(linkHrefs(filtered)).toEqual(['/']);
    expect(walk(filtered).some((node) => node.title === 'Settings' || node.key === 'settings')).toBe(false);
  });

  test('shows read navigation and hides review for a read user who can export', () => {
    const filtered = getNavItemsForAccess(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ)
    );

    expect(linkHrefs(filtered)).toEqual(READ_HREFS);
    expect(linkHrefs(filtered)).not.toContain('/review/applications');
    expect(walk(filtered).some((node) => node.title === 'Settings')).toBe(false);
  });

  test('does not add create links to the sidebar for WRITE', () => {
    const filtered = getNavItemsForAccess(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE, PERMISSIONS.EXPORTS_READ)
    );

    expect(linkHrefs(filtered)).toEqual(READ_HREFS);
    expect(linkHrefs(filtered)).not.toContain('/veterans/create');
    expect(linkHrefs(filtered)).not.toContain('/guardians/create');
    expect(linkHrefs(filtered)).not.toContain('/flights/create');
  });

  test('shows only Application Review for REVIEW without logistics permissions', () => {
    const filtered = getNavItemsForAccess(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_ACCEPT)
    );

    expect(linkHrefs(filtered)).toEqual(['/', '/review/applications']);
    expect(linkHrefs(filtered)).not.toContain('/search');
    expect(walk(filtered).some((node) => node.title === 'Settings')).toBe(false);
  });
});

describe('getVisibleNavItems', () => {
  const originalFlag = process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY;

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY;
    } else {
      process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = originalFlag;
    }
  });

  test('keeps Ad-hoc Query when the user can read records and the flag is on', () => {
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'true';
    const items = getVisibleNavItems(layoutConfig.navItems, canOnly(PERMISSIONS.RECORDS_READ));
    const adhoc = walk(items).find((node) => node.title === 'Ad-hoc Query');

    expect(adhoc?.href).toBe('/tools/query');
    expect(walk(items).some((node) => node.title === 'Tools' && node.items)).toBe(false);
    expect(walk(items).some((node) => node.title === 'Settings')).toBe(false);
  });

  test('hides Ad-hoc Query when the flag is off and still omits Settings', () => {
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'false';
    const items = getVisibleNavItems(layoutConfig.navItems, canAll);

    expect(linkHrefs(items)).toEqual(FULL_HREFS.filter((href) => href !== '/tools/query'));
    expect(walk(items).some((node) => node.title === 'Ad-hoc Query' || node.title === 'Settings')).toBe(false);
  });

  test('hides Ad-hoc Query when the user cannot read records even if the flag is on', () => {
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'true';
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.APPLICATIONS_REVIEW)
    );

    expect(linkHrefs(items)).toEqual(['/', '/review/applications']);
    expect(walk(items).some((node) => node.title === 'Ad-hoc Query')).toBe(false);
  });

  test('always includes Dashboard for any permission set including none', () => {
    expect(linkHrefs(getNavItemsForAccess(layoutConfig.navItems, canOnly()))).toEqual(['/']);
    expect(
      linkHrefs(
        getNavItemsForAccess(layoutConfig.navItems, canOnly(PERMISSIONS.APPLICATIONS_REVIEW))
      )
    ).toContain('/');
  });
});
