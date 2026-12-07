import React from 'react';
import { render, screen, within } from '@testing-library/react';

import '@testing-library/jest-dom';

import { paths } from '@/paths';

import { layoutConfig } from '../config';
import { MobileNav } from '../mobile-nav';
import { getVisibleNavItems } from '../nav-access';
import { SideNav } from '../vertical/side-nav';

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('2.1.0'),
  },
}));

function allowAll() {
  return true;
}

function visibleItems() {
  return getVisibleNavItems(layoutConfig.navItems, allowAll);
}

function waitlistGroup({ href } = {}) {
  return [
    {
      key: 'waitlist',
      title: 'Waitlist',
      icon: 'users',
      items: [
        {
          key: 'waitlist:list',
          title: 'Waitlist',
          ...(href ? { href } : {}),
        },
      ],
    },
  ];
}

describe('single-leaf nav hoisting', () => {
  test('shows the real Waitlist group as one link in the side nav and the phone menu', () => {
    const items = visibleItems();

    const { unmount } = render(<SideNav items={items} />);
    const sideLinks = screen.getAllByRole('link', { name: 'Waitlist' });
    expect(sideLinks).toHaveLength(1);
    expect(sideLinks[0]).toHaveAttribute('href', paths.main.waitlist.list);
    expect(screen.getAllByText('Waitlist')).toHaveLength(1);
    unmount();

    render(<MobileNav items={items} open onClose={() => {}} />);
    const mobileLinks = screen.getAllByRole('link', { name: 'Waitlist' });
    expect(mobileLinks).toHaveLength(1);
    expect(mobileLinks[0]).toHaveAttribute('href', paths.main.waitlist.list);
    expect(screen.getAllByText('Waitlist')).toHaveLength(1);
  });

  test.each([
    ['SideNav', SideNav],
    ['MobileNav', MobileNav],
  ])('%s keeps a same-title group heading when the only child has no href', (_name, Nav) => {
    const props = Nav === MobileNav ? { open: true, onClose: () => {} } : {};
    render(<Nav items={waitlistGroup()} {...props} />);

    expect(screen.queryByRole('link', { name: 'Waitlist' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Waitlist')).toHaveLength(2);
  });

  test('the live nav does not show a group heading plus a child for the primary links', () => {
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'true';
    render(<SideNav items={visibleItems()} />);
    const nav = screen.getByRole('navigation');

    for (const label of [
      'Veterans & Guardians',
      'Flights',
      'Waitlist',
      'Application Review',
      'Activity Log',
      'Reports',
      'Ad-hoc Query',
    ]) {
      expect(within(nav).getAllByText(label)).toHaveLength(1);
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
    }

    expect(within(nav).queryByText('General')).not.toBeInTheDocument();
    expect(within(nav).queryByText('Settings')).not.toBeInTheDocument();
  });
});
