import React from 'react';
import { screen, within } from '@testing-library/react';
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

import { ActivityList } from '../activity-list';
import { api } from '@/lib/api';
import { renderWithTheme } from '@/test/theme-render';

function installMatchMedia(matches) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: matches ? 390 : 1280 });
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

describe('Activity log at 390px (#344)', () => {
  beforeEach(() => {
    mockSearchParamsGet.mockImplementation(() => null);
    api.getRecentActivity.mockReset();
  });

  test('puts who changed it and when on one line and shows a contextual change fallback', async () => {
    installMatchMedia(true);
    api.getRecentActivity.mockResolvedValue([activity()]);
    renderWithTheme(<ActivityList />);

    const link = await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(link).toHaveAttribute('href', '/veterans/details?id=activity-1');
    const card = link.closest('li');
    expect(card).toBeTruthy();
    const changedBy = within(card).getByText(/Casey Morgan/);
    expect(within(changedBy.parentElement).getByText(/Mar 15, 2026/)).toBeInTheDocument();
    expect(within(card).getByText('Record modified')).toBeInTheDocument();
    expect(within(card).queryByText('—')).not.toBeInTheDocument();
    expect(within(card).queryByText('Veteran')).not.toBeInTheDocument();
  });

  test('shows a real change on the mobile card', async () => {
    installMatchMedia(true);
    api.getRecentActivity.mockResolvedValue([
      activity({ change: 'Updated the fictional phone number' }),
    ]);
    renderWithTheme(<ActivityList />);

    const card = (await screen.findByRole('link', { name: 'Riley Quinn' })).closest('li');
    expect(within(card).getByText('Change')).toBeInTheDocument();
    expect(within(card).getByText('Updated the fictional phone number')).toBeInTheDocument();
  });

  test('always shows the Change column with a fallback on desktop', async () => {
    installMatchMedia(false);
    api.getRecentActivity.mockResolvedValue([activity()]);
    renderWithTheme(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Change' })).toBeInTheDocument();
    expect(screen.getByText('Record modified')).toBeInTheDocument();
  });

  test('shows parsed diff on desktop when present', async () => {
    installMatchMedia(false);
    api.getRecentActivity.mockResolvedValue([
      activity({ change: 'changed phone from: 555 to: 556' }),
    ]);
    renderWithTheme(<ActivityList />);

    expect(await screen.findByRole('columnheader', { name: 'Change' })).toBeInTheDocument();
    expect(screen.getByText('phone')).toBeInTheDocument();
    expect(screen.getByText('555')).toBeInTheDocument();
    expect(screen.getByText('556')).toBeInTheDocument();
  });

  test('labels mobile page controls Prev and Next at 44px', async () => {
    installMatchMedia(true);
    const rows = Array.from({ length: 21 }, (_, index) =>
      activity({ id: `activity-${index}`, name: index === 0 ? 'Riley Quinn' : `Fictional Person ${index}` })
    );
    api.getRecentActivity.mockResolvedValue(rows);
    renderWithTheme(<ActivityList />);

    await screen.findByRole('link', { name: 'Riley Quinn' });
    const prevButtons = screen.getAllByRole('button', { name: 'Prev' });
    expect(prevButtons).toHaveLength(2);
    expect(prevButtons[0]).toHaveStyle({ minHeight: '44px' });
  });
});