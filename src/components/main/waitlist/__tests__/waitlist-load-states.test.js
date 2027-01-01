import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    getWaitlistVeteranGroups: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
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
import { toast } from '@/components/core/toaster';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';
import { renderWithUser } from '@/test/render-with-user';

function stubMatchMedia(matches) {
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

function failure(status) {
  const error = new Error('ECONNREFUSED 10.0.0.8');
  if (status) {
    error.status = status;
  }
  return error;
}

const casey = {
  id: 'vet-quinn',
  name: 'Casey Quinn',
  age: 78,
  city: 'Oak Park',
  appdate: '2024-03-01',
  birth_date: '1946-01-02',
  prefs: '',
  status: 'Active',
  vet_type: 'Korea',
  group: '100-1',
  pairings: [],
};

describe('WaitlistView error and empty states (#336)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    toast.error.mockClear();
    stubMatchMedia(false);
  });

  test.each([
    ['desktop', false],
    ['phone', true],
  ])('shows an inline alert when the waitlist fails to load on %s', async (_label, matches) => {
    stubMatchMedia(matches);
    api.getWaitlist.mockRejectedValue(failure(500));

    renderWithUser(<WaitlistView />);

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    expect(alert).toHaveClass('MuiAlert-colorError');
    expect(alert).not.toHaveAttribute('aria-label');
    expect(alert).toHaveAttribute('aria-labelledby');
    expect(alert).not.toHaveTextContent('ECONNREFUSED');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('retries and clears the alert when the next load succeeds', async () => {
    const user = userEvent.setup();
    api.getWaitlist.mockRejectedValueOnce(failure(500)).mockResolvedValueOnce([casey]);

    renderWithUser(<WaitlistView />);

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('toasts once when veteran groups fail and still shows the waitlist', async () => {
    api.getWaitlist.mockResolvedValue({ rows: [casey], total_rows: 1 });
    api.getWaitlistVeteranGroups.mockRejectedValueOnce(failure(500));

    renderWithUser(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith("Couldn't load veteran groups. Try again.");
    expect(toast.error.mock.calls[0][0]).not.toMatch(/ECONNREFUSED/);
  });

  test.each([403, 404])('does not offer Try again for a %s response', async (status) => {
    api.getWaitlist.mockRejectedValue(failure(status));
    renderWithUser(<WaitlistView />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  test('shows the shared compact denial for a 403 without permission names', async () => {
    api.getWaitlist.mockRejectedValue(failure(403));
    renderWithUser(<WaitlistView />, { permissions: ['records:read'] });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("You don't have access to this page");
    expect(alert).toHaveTextContent('To request access, contact an SSHF administrator.');
    expect(alert).not.toHaveTextContent(/records:read|localhost/i);
    expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  test.each([
    ['desktop', false],
    ['phone', true],
  ])('shows an empty state with no Clear filters on %s when nobody is waiting', async (_label, matches) => {
    stubMatchMedia(matches);
    api.getWaitlist.mockResolvedValue({ rows: [], total_rows: 0 });

    renderWithUser(<WaitlistView />);

    const empty = await screen.findByRole('status', { name: /no veterans/i });
    expect(empty).not.toHaveAttribute('aria-label');
    expect(empty).toHaveAttribute('aria-labelledby');
    expect(within(empty).queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('shows an empty state when no guardians are waiting', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'type' ? 'guardians' : null));
    api.getWaitlist.mockResolvedValue({ rows: [], total_rows: 0 });

    renderWithUser(<WaitlistView />);

    expect(await screen.findByRole('status', { name: /no guardians/i })).toBeInTheDocument();
  });

  test('keeps the empty state hidden while the waitlist is loading', async () => {
    let resolveWaitlist;
    api.getWaitlist.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveWaitlist = resolve;
        })
    );

    renderWithUser(<WaitlistView />);

    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    resolveWaitlist({ rows: [], total_rows: 0 });

    expect(await screen.findByRole('status', { name: /no veterans/i })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
