import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { getRecentActivityParamsLimitMax } from '@/schemas/generated/getRecentActivityParams.zod';
import { renderWithUser } from '@/test/render-with-user';

import { api } from '@/lib/api';
import { ActivityList } from '@/components/main/activity/activity-list';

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
  expect(selects.length).toBeGreaterThan(0);
  await user.click(selects[0]);
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: String(size) }));
}

describe('Activity rows per page (#332)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getRecentActivity.mockReset();
    api.getRecentActivity.mockResolvedValue(
      Array.from({ length: 26 }, (_, index) =>
        activity({ id: `a-${index}`, name: index === 0 ? 'Riley Quinn' : `Fictional Person ${index}` })
      )
    );
    window.history.pushState({}, '', '/activity');
    installMatchMedia(false);
  });

  test('shows 25, 50, and 100 as rows-per-page choices', async () => {
    const user = userEvent.setup();
    renderWithUser(<ActivityList />);

    expect(await screen.findByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
    const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
    expect(selects).toHaveLength(2);

    await user.click(selects[0]);
    const listbox = await screen.findByRole('listbox');
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['25', '50', '100']);
  });

  test.each([
    [50, 51],
    [100, 100],
  ])(
    'changing rows per page to %s refetches from the first page without exceeding the API maximum',
    async (size, expectedLimit) => {
      mockActivityQuery({ type: 'modified', page: '1' });
      const user = userEvent.setup();
      renderWithUser(<ActivityList />);

      expect(await screen.findByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
      mockReplace.mockClear();
      api.getRecentActivity.mockClear();

      await chooseRowsPerPage(user, size);

      expect(mockReplace).toHaveBeenCalledWith('?type=modified&page=0', { scroll: false });

      await waitFor(() => {
        expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
      });
      expect(api.getRecentActivity).toHaveBeenCalledWith({
        type: 'modified',
        offset: 0,
        limit: expectedLimit,
      });
      expect(expectedLimit).toBeLessThanOrEqual(getRecentActivityParamsLimitMax);
    }
  );

  test('changing rows per page to 25 after another size refetches from the first page', async () => {
    mockActivityQuery({ type: 'modified', page: '1' });
    const user = userEvent.setup();
    renderWithUser(<ActivityList />);

    expect(await screen.findByRole('link', { name: 'Riley Quinn' })).toBeInTheDocument();
    await chooseRowsPerPage(user, 50);
    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalled();
    });

    mockReplace.mockClear();
    api.getRecentActivity.mockClear();

    await chooseRowsPerPage(user, 25);

    expect(mockReplace).toHaveBeenCalledWith('?type=modified&page=0', { scroll: false });

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalledTimes(1);
    });
    expect(api.getRecentActivity).toHaveBeenCalledWith({
      type: 'modified',
      offset: 0,
      limit: 26,
    });
    expect(26).toBeLessThanOrEqual(getRecentActivityParamsLimitMax);
  });
});
