import React from 'react';
import { screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getWaitlist: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => false,
    hasAccess: true,
    permissions: [],
  }),
}));

import { api } from '@/lib/api';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';
import { renderWithUser } from '@/test/render-with-user';

function stubDesktopMatchMedia() {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

describe('WaitlistView error and empty states (#336)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    stubDesktopMatchMedia();
  });

  test('shows a persistent inline alert when the waitlist fails to load', async () => {
    api.getWaitlist.mockRejectedValue(new Error('ECONNREFUSED 10.0.0.8'));

    renderWithUser(<WaitlistView />);

    const alert = await screen.findByRole('alert', { name: /Couldn't load the waitlist/i });
    expect(alert).not.toHaveTextContent('ECONNREFUSED');
    expect(within(alert).queryByText('ECONNREFUSED 10.0.0.8')).not.toBeInTheDocument();
  });

  test('shows a plain-language empty state when no veterans are waiting', async () => {
    api.getWaitlist.mockResolvedValue([]);

    renderWithUser(<WaitlistView />);

    const empty = await screen.findByRole('status', { name: 'No veterans on the waitlist.' });
    expect(within(empty).queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('shows a plain-language empty state when no guardians are waiting', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'type' ? 'guardians' : null));
    api.getWaitlist.mockResolvedValue([]);

    renderWithUser(<WaitlistView />);

    expect(
      await screen.findByRole('status', { name: 'No guardians on the waitlist.' })
    ).toBeInTheDocument();
  });
});
