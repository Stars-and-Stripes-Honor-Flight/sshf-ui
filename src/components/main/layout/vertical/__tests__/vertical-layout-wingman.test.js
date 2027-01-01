import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { DESKTOP_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import { wingmanCatalog } from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';

import { VerticalLayout } from '../vertical-layout';

const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

jest.mock('@/hooks/use-settings', () => ({
  useSettings: () => ({ settings: { navColor: 'evident', colorScheme: 'light' } }),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { avatar: null } }),
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/components/main/layout/mobile-nav', () => ({
  MobileNav: () => null,
}));

jest.mock('@/components/main/layout/user-popover/user-popover', () => ({
  UserPopover: () => null,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('2.1.0'),
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

describe('VerticalLayout Wingman provider', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.getPublicApiVersion.mockResolvedValue('2.1.0');
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
  });

  afterEach(() => {
    restoreViewport?.();
  });

  test('mounts Wingman in the layout header and opens the assistant from that button', async () => {
    render(
      <VerticalLayout>
        <div>Flight details stay visible</div>
      </VerticalLayout>
    );

    expect(screen.getByText('Flight details stay visible')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Wingman' }));
    expect(await screen.findByRole('complementary', { name: 'Wingman assistant' })).toBeInTheDocument();
    expect(screen.getByText('Flight details stay visible')).toBeInTheDocument();
  });
});
