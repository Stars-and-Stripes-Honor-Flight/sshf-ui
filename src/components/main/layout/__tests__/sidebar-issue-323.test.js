/**
 * Issue #323 — flattened sidebar (TDD phase 1).
 *
 * These tests describe the navigation staff should see. They render the real
 * sidebar config through SideNav and MobileNav. Nothing here is production code.
 *
 * Labels follow the issue list and UI standards §1:
 * "Veterans & Guardians" (never "People"), no Settings item, one Reports link
 * at /reports, and Ad-hoc Query kept. The attached mockups still draw "People",
 * "Exports", and "Settings"; those drawings are superseded by the issue note
 * and by docs/UI_STANDARDS.md §1.
 */
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

import { layoutConfig } from '../config';
import { MobileNav } from '../mobile-nav';
import { getVisibleNavItems } from '../nav-access';
import { SideNav } from '../vertical/side-nav';

let mockPathname = '/search';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('9.9.9'),
  },
}));

/** Destinations a staff member with full nav access should see, in order. */
const PRIMARY_LINKS = [
  ['Dashboard', '/'],
  ['Veterans & Guardians', '/search'],
  ['Flights', '/search-flights'],
  ['Waitlist', '/waitlist'],
  ['Application Review', '/review/applications'],
  ['Activity Log', '/activity'],
  ['Reports', '/reports'],
  ['Ad-hoc Query', '/tools/query'],
];

function allowAll() {
  return true;
}

function canOnly(...allowed) {
  return (permission) => allowed.includes(permission);
}

function itemsFor(can) {
  return getVisibleNavItems(layoutConfig.navItems, can);
}

function linkPairs(nav) {
  return within(nav)
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')]);
}

describe('flattened sidebar (#323)', () => {
  beforeEach(() => {
    mockPathname = '/search';
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'true';
  });

  test('desktop side nav (1280×800) is one flat list of primary links', () => {
    window.innerWidth = 1280;
    window.innerHeight = 800;

    render(<SideNav items={itemsFor(allowAll)} />);
    const nav = screen.getByRole('navigation');

    expect(linkPairs(nav)).toEqual(PRIMARY_LINKS);
    expect(within(nav).queryByRole('button')).not.toBeInTheDocument();
    expect(within(nav).queryByText('General')).not.toBeInTheDocument();
    expect(within(nav).queryByText('People')).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Exports' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Veteran Details' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Guardian Details' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Flight Details' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: /Create/ })).not.toBeInTheDocument();
  });

  test('keeps the original 210px logo in the desktop side nav', () => {
    render(<SideNav items={itemsFor(allowAll)} />);

    const logo = screen.getByRole('img', { name: 'Stars and Stripes Honor Flight Logo' });

    expect(logo).toHaveAttribute('height', '210');
    expect(logo).toHaveAttribute('width', '210');
    expect(logo.closest('a')).toHaveAttribute('href', paths.home);
  });

  test('keeps the original 210px logo in the mobile nav drawer', () => {
    render(<MobileNav items={itemsFor(allowAll)} open onClose={() => {}} />);

    const logo = screen.getByRole('img', { name: 'Stars and Stripes Honor Flight Logo' });

    expect(logo).toHaveAttribute('height', '210');
    expect(logo).toHaveAttribute('width', '210');
    expect(logo.closest('a')).toHaveAttribute('href', paths.home);
  });

  test('mobile drawer (390px) shows the same flat links and a labeled close control', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    window.innerWidth = 390;

    render(<MobileNav items={itemsFor(allowAll)} open onClose={onClose} />);
    const nav = screen.getByRole('navigation');

    expect(linkPairs(nav)).toEqual(PRIMARY_LINKS);
    expect(within(nav).queryByText('People')).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();

    const close = screen.getByRole('button', { name: 'Close navigation' });
    await user.click(close);
    expect(onClose).toHaveBeenCalled();
  });

  test('hides Ad-hoc Query when the feature flag is off and still lists the other links', () => {
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'false';

    render(<SideNav items={itemsFor(allowAll)} />);
    const nav = screen.getByRole('navigation');
    const pairs = linkPairs(nav);

    expect(pairs).toEqual(PRIMARY_LINKS.filter(([, href]) => href !== '/tools/query'));
    expect(within(nav).queryByRole('link', { name: 'Ad-hoc Query' })).not.toBeInTheDocument();
  });

  test('shows Reports only with exports:read and keeps Ad-hoc Query for records:read', () => {
    const withoutReview = PRIMARY_LINKS.filter(([label]) => label !== 'Application Review');
    const readOnly = withoutReview.filter(([label]) => label !== 'Reports');

    const { unmount } = render(
      <SideNav items={itemsFor(canOnly(PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ))} />
    );
    let nav = screen.getByRole('navigation');
    expect(linkPairs(nav)).toEqual(withoutReview);
    expect(within(nav).queryByRole('link', { name: 'Application Review' })).not.toBeInTheDocument();
    unmount();

    render(<SideNav items={itemsFor(canOnly(PERMISSIONS.RECORDS_READ))} />);
    nav = screen.getByRole('navigation');
    expect(linkPairs(nav)).toEqual(readOnly);
    expect(within(nav).queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Ad-hoc Query' })).toHaveAttribute('href', '/tools/query');
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
  });

  test('marks Dashboard as current only on the home path, not on other routes', () => {
    mockPathname = '/';
    const { unmount } = render(<SideNav items={itemsFor(allowAll)} />);
    let nav = screen.getByRole('navigation');
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
    unmount();

    for (const pathname of ['/search', '/flights', '/veterans', '/waitlist']) {
      mockPathname = pathname;
      const { unmount: tearDown } = render(<SideNav items={itemsFor(allowAll)} />);
      nav = screen.getByRole('navigation');
      expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current', 'page');
      tearDown();
    }
  });

  test.each([
    ['/', 'Dashboard'],
    ['/search', 'Veterans & Guardians'],
    ['/veterans/details', 'Veterans & Guardians'],
    ['/guardians/details', 'Veterans & Guardians'],
    ['/search-flights', 'Flights'],
    ['/flights/details', 'Flights'],
  ])('marks %s with the parent link %s as the current page', (pathname, currentLabel) => {
    mockPathname = pathname;

    render(<SideNav items={itemsFor(allowAll)} />);
    const nav = screen.getByRole('navigation');
    const current = within(nav).getByRole('link', { name: currentLabel });

    expect(current).toHaveAttribute('aria-current', 'page');
    for (const [label] of PRIMARY_LINKS) {
      if (label === currentLabel) continue;
      expect(within(nav).getByRole('link', { name: label })).not.toHaveAttribute('aria-current', 'page');
    }
  });
});
