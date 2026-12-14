import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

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

import { api } from '@/lib/api';
import { ActivityList } from '@/components/main/activity/activity-list';
import { renderWithUser } from '@/test/render-with-user';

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

describe('Activity grid kit (#384 Phase A)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getRecentActivity.mockReset();
    installMatchMedia(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  });

  test('uses GridToolbar with Activity type filter and sticky table header on desktop', async () => {
    api.getRecentActivity.mockResolvedValue([activity()]);
    renderWithUser(<ActivityList />);

    const name = await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(name).toHaveAttribute('href', '/veterans/details?id=activity-1');
    expect(screen.getByRole('toolbar', { name: 'Recent Activity' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Activity type' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('data-sticky', 'true');
    expect(screen.getByText('Record modified')).toBeInTheDocument();
  });

  test('renders pairing activity with users icon and partner name', async () => {
    api.getRecentActivity.mockResolvedValue([
      activity({
        type: 'Veteran',
        name: 'Jamie Testcase',
        change: 'paired to: Timothy Quinn',
      }),
    ]);
    renderWithUser(<ActivityList />);

    await screen.findByRole('link', { name: 'Jamie Testcase' });
    expect(screen.getByText('Paired to')).toBeInTheDocument();
    expect(screen.getByText('Timothy Quinn')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Veteran' })).toHaveLength(1);
    expect(screen.queryByText('paired to: Timothy Quinn')).not.toBeInTheDocument();
  });

  test('renders unpaired from with warning link-break styling', async () => {
    api.getRecentActivity.mockResolvedValue([
      activity({
        type: 'Guardian',
        name: 'Riley Quinn',
        change: 'unpaired from: Heather Newman',
      }),
    ]);
    renderWithUser(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(screen.getByText('Unpaired from')).toBeInTheDocument();
    expect(screen.getByText('Heather Newman')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Guardian' })).toHaveLength(1);
  });

  test('renders parsed from/to diff pills', async () => {
    api.getRecentActivity.mockResolvedValue([
      activity({ change: 'changed status from: Active to: Flown' }),
    ]);
    renderWithUser(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(screen.getByText('status')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Flown')).toBeInTheDocument();
  });

  test('shows top and bottom paging controls', async () => {
    const rows = Array.from({ length: 21 }, (_, index) => activity({ id: `a-${index}`, name: `Person ${index}` }));
    api.getRecentActivity.mockResolvedValue(rows);
    renderWithUser(<ActivityList />);

    await screen.findByRole('link', { name: 'Person 0' });
    expect(screen.getAllByRole('button', { name: /go to next page/i })).toHaveLength(2);
  });

  test('uses mobile cards below 900px', async () => {
    installMatchMedia(true);
    api.getRecentActivity.mockResolvedValue([activity()]);
    renderWithUser(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Recent activity' })).toBeInTheDocument();
  });

  test('offers Clear on empty filtered results', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'type' ? 'added' : key === 'page' ? '1' : null));
    api.getRecentActivity.mockResolvedValue([]);
    const user = userEvent.setup();
    renderWithUser(<ActivityList />);

    await screen.findByText('No activities found.');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(mockReplace).toHaveBeenCalled();
  });
});