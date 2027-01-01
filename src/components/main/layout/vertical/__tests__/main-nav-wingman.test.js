import * as React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';

import '@testing-library/jest-dom';

import { DESKTOP_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import { wingmanCatalog } from '@/test/wingman-fixtures';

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
  let restoreViewport;

  beforeEach(() => {
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
  });

  afterEach(() => {
    restoreViewport?.();
  });

  test('places the Wingman button immediately before the account menu in the same action group', async () => {
    render(
      <WingmanProvider>
        <MainNav items={[]} />
      </WingmanProvider>
    );

    const header = await screen.findByTestId('main-nav-header');
    const wingman = await screen.findByRole('button', { name: 'Wingman' });
    const account = screen.getByRole('button', { name: 'Account menu' });
    const buttons = within(header).getAllByRole('button');
    const wingmanIndex = buttons.indexOf(wingman);
    const accountIndex = buttons.indexOf(account);

    expect(header).toContainElement(wingman);
    expect(header).toContainElement(account);
    expect(accountIndex).toBe(wingmanIndex + 1);
    expect(within(header).queryByText(/^Beta$/i)).not.toBeInTheDocument();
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
