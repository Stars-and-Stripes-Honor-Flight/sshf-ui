import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ActivityList } from '../activity-list';
import { api } from '@/lib/api';
import { cssToken, renderWithTheme } from '@/test/theme-render';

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
    recdate: '2026-03-15T15:04:00Z',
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

  test('puts who and when on the first line of a mobile card and hides an empty change', async () => {
    installMatchMedia(true);
    pageOfEmptyChanges();
    renderWithTheme(<ActivityList />);

    const link = await screen.findByRole('link', { name: 'Riley Quinn' });
    const card = link.closest('.MuiCard-root');
    expect(within(link.parentElement).getByText(/Mar 15, 2026/)).toBeInTheDocument();
    expect(within(card).queryByText('—')).not.toBeInTheDocument();
    expect(within(card).queryByText('Change')).not.toBeInTheDocument();
  });

  test('hides the Change column on the wider table when every change is empty', async () => {
    installMatchMedia(false);
    pageOfEmptyChanges();
    renderWithTheme(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(screen.queryByRole('columnheader', { name: 'Change' })).not.toBeInTheDocument();
  });

  test('gives pagination arrows a 44px touch target', async () => {
    installMatchMedia(true);
    pageOfEmptyChanges();
    renderWithTheme(<ActivityList />);

    await waitFor(() => {
      expect(api.getRecentActivity).toHaveBeenCalled();
    });
    const next = await screen.findByRole('button', { name: 'Go to next page' });
    const previous = screen.getByRole('button', { name: 'Go to previous page' });
    expect(cssToken(next, '--IconButton-size')).toBe('44px');
    expect(cssToken(previous, '--IconButton-size')).toBe('44px');
  });
});
