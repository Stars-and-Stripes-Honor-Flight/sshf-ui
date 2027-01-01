import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import { installMatchMedia, wingmanCatalog } from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';

import { MainNav } from '../main-nav';

const mockCan = jest.fn();

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { avatar: null } }),
}));

jest.mock('@/components/main/layout/mobile-nav', () => ({
  MobileNav: () => null,
}));

jest.mock('@/components/main/layout/user-popover/user-popover', () => ({
  UserPopover: () => null,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

describe('MainNav Wingman button', () => {
  beforeEach(() => {
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    installMatchMedia({ mobile: false });
  });

  test('renders without a WingmanProvider so existing header tests stay valid', async () => {
    render(<MainNav items={[]} />);

    expect(await screen.findByTestId('main-nav-header')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument();
  });

  test('places the Wingman button in the header next to the account menu when gated on', async () => {
    render(
      <WingmanProvider>
        <MainNav items={[]} />
      </WingmanProvider>
    );

    const header = await screen.findByTestId('main-nav-header');
    expect(await screen.findByRole('button', { name: 'Wingman' })).toBeInTheDocument();
    expect(header).toContainElement(screen.getByRole('button', { name: 'Wingman' }));
    expect(header).toContainElement(screen.getByRole('button', { name: 'Account menu' }));
  });

  test('does not render the Wingman button when interpret is disabled', async () => {
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog({ features: { interpret: false } }));

    render(
      <WingmanProvider>
        <MainNav items={[]} />
      </WingmanProvider>
    );

    await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });
});
