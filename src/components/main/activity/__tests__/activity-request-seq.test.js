import React from 'react';
import { act, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import { renderWithUser } from '@/test/render-with-user';

import { api } from '@/lib/api';
import { UserContext } from '@/contexts/auth/user-context';
import { ActivityList } from '@/components/main/activity/activity-list';

const activityUser = {
  user: {
    id: 'user-casey-quinn',
    email: 'casey.quinn@example.com',
    firstName: 'Casey',
    lastName: 'Quinn',
    name: 'Casey Quinn',
    hasAccess: true,
    permissions: [],
  },
  error: null,
  isLoading: false,
  flightsLoading: false,
  flights: [],
  checkSession: async () => {},
};

function activityTree() {
  return (
    <UserContext.Provider value={activityUser}>
      <ActivityList />
    </UserContext.Provider>
  );
}

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

jest.mock('@/lib/api', () => ({
  api: { getRecentActivity: jest.fn() },
}));

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function activity(overrides = {}) {
  return {
    id: 'activity-1',
    type: 'Veteran',
    name: 'Riley Quinn',
    change: '—',
    recby: 'Casey Morgan',
    recdate: '2026-03-15T12:00:00Z',
    ...overrides,
  };
}

function mockActivityQuery({ type = null, page = null } = {}) {
  mockSearchParamsGet.mockImplementation((key) => {
    if (key === 'type') return type;
    if (key === 'page') return page;
    return null;
  });
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (page != null) params.set('page', page);
  const query = params.toString();
  window.history.pushState({}, '', query ? `/activity?${query}` : '/activity');
}

describe('Activity request sequencing', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getRecentActivity.mockReset();
    window.history.pushState({}, '', '/activity');
    installMatchMedia(false);
  });

  test('ignores a superseded getRecentActivity response when a newer request finishes first', async () => {
    let resolveSlow;
    const slowPromise = new Promise((resolve) => {
      resolveSlow = resolve;
    });
    api.getRecentActivity
      .mockImplementationOnce(() => slowPromise)
      .mockResolvedValueOnce([activity({ id: 'newer-1', name: 'Newer Person' })]);

    const { rerender } = renderWithUser(<ActivityList />);
    expect(api.getRecentActivity).toHaveBeenCalledTimes(1);

    mockActivityQuery({ page: '1' });
    rerender(activityTree());

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByRole('link', { name: 'Newer Person' })).toBeInTheDocument();

    await act(async () => {
      resolveSlow([activity({ id: 'stale-1', name: 'Stale Person' })]);
      await slowPromise;
    });

    expect(screen.queryByRole('link', { name: 'Stale Person' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Newer Person' })).toBeInTheDocument();
  });
});
