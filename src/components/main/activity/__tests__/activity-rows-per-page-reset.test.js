import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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

async function chooseRowsPerPage(user, size) {
  const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
  await user.click(selects[0]);
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: String(size) }));
}

describe('Activity rows per page reset', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getRecentActivity.mockReset();
    api.getRecentActivity.mockResolvedValue(
      Array.from({ length: 60 }, (_, index) =>
        activity({ id: `a-${index}`, name: index === 0 ? 'Riley Quinn' : `Fictional Person ${index}` })
      )
    );
    window.history.pushState({}, '', '/activity');
    installMatchMedia(false);
  });

  test('does not fetch again after the URL page catches up to the rows-per-page reset', async () => {
    mockActivityQuery({ type: 'modified', page: '1' });
    const user = userEvent.setup();
    const { rerender } = renderWithUser(<ActivityList />);

    expect(await screen.findByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
    api.getRecentActivity.mockClear();

    await chooseRowsPerPage(user, 50);

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
    });
    expect(api.getRecentActivity).toHaveBeenCalledWith({
      type: 'modified',
      offset: 0,
      limit: 51,
    });

    mockActivityQuery({ type: 'modified', page: '0' });
    rerender(activityTree());

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
    });
    expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
  });

  test('does not fetch the previous page when Next is clicked before the reset URL lands', async () => {
    mockActivityQuery({ type: 'modified', page: '1' });
    const user = userEvent.setup();
    renderWithUser(<ActivityList />);

    expect(await screen.findByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
    api.getRecentActivity.mockClear();

    await chooseRowsPerPage(user, 50);

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
    });

    await user.click(screen.getAllByRole('button', { name: /go to next page/i })[0]);

    expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
    expect(api.getRecentActivity).toHaveBeenCalledWith({
      type: 'modified',
      offset: 0,
      limit: 51,
    });
  });

  test('follows a later URL page when back or forward replaces a pending reset', async () => {
    mockActivityQuery({ type: 'modified', page: '1' });
    const user = userEvent.setup();
    const { rerender } = renderWithUser(<ActivityList />);

    expect(await screen.findByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
    api.getRecentActivity.mockClear();

    await chooseRowsPerPage(user, 50);

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
    });

    mockActivityQuery({ type: 'modified', page: '2' });
    rerender(activityTree());

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalledWith({
        type: 'modified',
        offset: 100,
        limit: 51,
      });
    });
  });
});
