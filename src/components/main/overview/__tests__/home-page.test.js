import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import Page from '@/app/(main)/page';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';

import { dashboardFixture } from './dashboard-fixture';

const mockCan = jest.fn();

jest.mock('@/components/main/overview/hero', () => ({
  Hero: () => <div>Home hero</div>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getDashboard: jest.fn(),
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
    mockCan.mockReset();
    api.getDashboard.mockReset();
    api.getDashboard.mockResolvedValue(dashboardFixture());
  });

  test('replaces the blank hero with the dashboard for a records:read user', async () => {
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);

    render(<Page />);

    expect(await screen.findByRole('heading', { name: 'Test Flight A' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Waitlist' })).toBeInTheDocument();
    expect(screen.queryByText('Home hero')).not.toBeInTheDocument();
    expect(api.getDashboard).toHaveBeenCalledTimes(1);
  });

  test('keeps the hero and does not call the dashboard without records:read', async () => {
    mockCan.mockImplementation(() => false);

    render(<Page />);

    expect(screen.getByText('Home hero')).toBeInTheDocument();
    await waitFor(() => {
      expect(api.getDashboard).not.toHaveBeenCalled();
    });
    expect(screen.queryByRole('heading', { name: 'Waitlist' })).not.toBeInTheDocument();
  });
});
