import * as React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { MainNav } from '../main-nav';

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { avatar: null } }),
}));

jest.mock('@/components/main/layout/mobile-nav', () => ({
  MobileNav: () => null,
}));

jest.mock('@/components/main/layout/user-popover/user-popover', () => ({
  UserPopover: () => null,
}));

describe('MainNav without WingmanProvider', () => {
  test('renders the header and account menu when no Wingman provider is mounted', async () => {
    render(<MainNav items={[]} />);

    expect(await screen.findByTestId('main-nav-header')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument();
  });
});
