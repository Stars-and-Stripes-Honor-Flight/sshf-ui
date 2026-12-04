import React from 'react';
import { screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ActivityList } from '../activity-list';
import { api } from '@/lib/api';
import { renderWithTheme, responsiveToken } from '@/test/theme-render';

const mockNav = { type: 'modified', page: null };

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  useSearchParams: () => ({
    get: (key) => (key === 'type' ? mockNav.type : key === 'page' ? mockNav.page : null),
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

function activity(overrides) {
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

function pageOfEmptyChanges() {
  const rows = Array.from({ length: 21 }, (_, index) =>
    activity({ id: `activity-${index}`, name: index === 0 ? 'Riley Quinn' : `Fictional Person ${index}` })
  );
  api.getRecentActivity.mockResolvedValue(rows);
}

describe('Activity log at 390px (#344)', () => {
  beforeEach(() => {
    mockNav.type = 'modified';
    mockNav.page = null;
  });

  test('puts who changed it and when on the first line and hides an empty change', async () => {
    installMatchMedia(true);
    pageOfEmptyChanges();
    renderWithTheme(<ActivityList />);

    const link = await screen.findByRole('link', { name: 'Riley Quinn' });
    const card = link.closest('.MuiCard-root');
    const changedBy = within(card).getByText('Casey Morgan');
    expect(within(changedBy.parentElement).getByText(/Mar 15, 2026/)).toBeInTheDocument();
    expect(within(card).queryByText('—')).not.toBeInTheDocument();
    expect(within(card).queryByText('Change')).not.toBeInTheDocument();
  });

  test('shows a real change on the mobile card', async () => {
    installMatchMedia(true);
    api.getRecentActivity.mockResolvedValue([
      activity({ change: 'Updated the fictional phone number' }),
    ]);
    renderWithTheme(<ActivityList />);

    const card = (await screen.findByRole('link', { name: 'Riley Quinn' })).closest('.MuiCard-root');
    expect(within(card).getByText('Change')).toBeInTheDocument();
    expect(within(card).getByText('Updated the fictional phone number')).toBeInTheDocument();
  });

  test('hides the Change column when every change is empty and keeps the other columns', async () => {
    installMatchMedia(false);
    pageOfEmptyChanges();
    renderWithTheme(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Changed By' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Date/Time' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Change' })).not.toBeInTheDocument();
  });

  test('shows the Change column when a row has a real change', async () => {
    installMatchMedia(false);
    api.getRecentActivity.mockResolvedValue([
      activity({ change: 'Updated the fictional phone number' }),
    ]);
    renderWithTheme(<ActivityList />);

    expect(await screen.findByRole('columnheader', { name: 'Change' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Updated the fictional phone number' })).toBeInTheDocument();
  });

  test('gives pagination arrows a 44px touch target on a phone and 40px from md up', async () => {
    installMatchMedia(false);
    pageOfEmptyChanges();
    renderWithTheme(<ActivityList />);

    const next = await screen.findByRole('button', { name: 'Go to next page' });
    const previous = screen.getByRole('button', { name: 'Go to previous page' });
    expect(responsiveToken(next, '--IconButton-size')).toMatchObject({ xs: '44px', md: '40px' });
    expect(responsiveToken(previous, '--IconButton-size')).toMatchObject({ xs: '44px', md: '40px' });
  });
});
