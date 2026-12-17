import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import Page from '@/app/(main)/page';

import { catalogFixture } from '@/test/home-search-fixtures';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

import { dashboardFixture } from './dashboard-fixture';

const mockPush = jest.fn();
const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/components/main/overview/hero', () => ({
  Hero: () => <div>Home hero</div>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getDashboard: jest.fn(),
    getSearchCatalog: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

describe('Home page', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockCan.mockReset();
    api.getDashboard.mockReset();
    api.getDashboard.mockResolvedValue(dashboardFixture());
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(catalogFixture());
  });

  test('replaces the blank hero with the dashboard for a records:read user', async () => {
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    const user = userEvent.setup();

    render(<Page />);

    expect(await screen.findByRole('heading', { name: 'Test Flight A' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Waitlist' })).toBeInTheDocument();
    expect(screen.queryByText('Home hero')).not.toBeInTheDocument();
    expect(api.getDashboard).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();

    await user.click(screen.getByRole('heading', { name: 'Waitlist' }));
    expect(mockPush).toHaveBeenCalledWith(paths.main.waitlist.list);

    await user.click(screen.getByRole('heading', { name: 'Test Flight A' }));
    expect(mockPush).toHaveBeenCalledWith(paths.main.flights.details('flight-a'));
  });

  test('keeps the hero and does not call the dashboard without records:read', async () => {
    mockCan.mockImplementation(() => false);

    render(<Page />);

    expect(screen.getByText('Home hero')).toBeInTheDocument();
    await waitFor(() => {
      expect(api.getDashboard).not.toHaveBeenCalled();
    });
    expect(api.getSearchCatalog).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Waitlist' })).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });
});