/**
 * Issue #323 / UI standards §1 — profile and Sign out live in the top-right
 * avatar menu, and the phone menu control has an accessible name.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { MainNav } from '../main-nav';
import { UserPopover } from '../../user-popover/user-popover';

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: {
      name: 'Casey Quinn',
      firstName: 'Casey',
      lastName: 'Quinn',
      avatar: null,
    },
  }),
}));

jest.mock('@mui/material/styles', () => {
  const actual = jest.requireActual('@mui/material/styles');
  return {
    ...actual,
    useColorScheme: () => ({ mode: 'light', setMode: jest.fn() }),
  };
});

const mockSignOutAndRedirect = jest.fn();

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: { signOut: jest.fn().mockResolvedValue(undefined) },
}));

jest.mock('@/lib/auth/sign-out', () => ({
  signOutAndRedirect: (...args) => mockSignOutAndRedirect(...args),
}));


jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('9.9.9'),
  },
}));

const flatItems = [
  {
    key: 'general',
    items: [
      { key: 'search', title: 'Veterans & Guardians', href: '/search', icon: 'address-book' },
      { key: 'flights', title: 'Flights', href: '/search-flights', icon: 'airplane' },
    ],
  },
];

describe('top bar account menu and mobile menu button (#323)', () => {
  test('the mobile menu button is named and opens the drawer at 390px', async () => {
    const user = userEvent.setup();
    window.innerWidth = 390;

    render(<MainNav items={flatItems} />);

    const openNav = screen.getByRole('button', { name: 'Open navigation' });
    await user.click(openNav);

    expect(screen.getByRole('link', { name: 'Veterans & Guardians' })).toHaveAttribute('href', '/search');
    expect(screen.getByRole('link', { name: 'Flights' })).toHaveAttribute('href', '/search-flights');
  });

  test('the avatar button is named and its menu has Account and Sign out', async () => {
    const user = userEvent.setup();
    window.innerWidth = 1280;

    render(<MainNav items={flatItems} />);

    await user.click(screen.getByRole('button', { name: 'Account menu' }));

    expect(screen.getByRole('menuitem', { name: 'Account' })).toHaveAttribute('href', '/settings/account');
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
  });

  test('UserPopover names the sign-out action Sign out', () => {
    render(
      <UserPopover
        open
        anchorEl={document.body}
        onClose={() => {}}
        user={{ name: 'Casey Quinn', firstName: 'Casey', lastName: 'Quinn' }}
      />
    );

    expect(screen.getByRole('menuitem', { name: 'Account' })).toHaveAttribute('href', '/settings/account');
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
  });

  test('Sign out uses the shared sign-out helper', async () => {
    const user = userEvent.setup();
    mockSignOutAndRedirect.mockResolvedValue(undefined);

    render(
      <UserPopover
        open
        anchorEl={document.body}
        onClose={() => {}}
        user={{ name: 'Casey Quinn', firstName: 'Casey', lastName: 'Quinn' }}
      />
    );

    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(mockSignOutAndRedirect).toHaveBeenCalledTimes(1);
  });
});

