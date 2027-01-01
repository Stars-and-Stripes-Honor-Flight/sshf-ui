import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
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

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => false,
    hasAccess: true,
    permissions: [],
  }),
}));

const makeVeteran = (overrides = {}) => ({
  id: 'vet-1',
  name: 'Finley Demoson',
  age: 91,
  city: 'Waukesha',
  appdate: '2024-03-14',
  birth_date: '1935-02-03',
  prefs: 'Prefers an aisle seat near the front.',
  status: 'Active',
  vet_type: 'Korea',
  group: '923-3',
  pairings: [{ id: 'grd-1', name: 'Jamie Testcase' }],
  ...overrides,
});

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

function mockWaitlistQuery({ type = null, page = null } = {}) {
  mockSearchParamsGet.mockImplementation((key) => {
    if (key === 'type') return type;
    if (key === 'page') return page;
    return null;
  });
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (page != null) params.set('page', page);
  const query = params.toString();
  window.history.pushState({}, '', query ? `/waitlist?${query}` : '/waitlist');
}

async function chooseRowsPerPage(user, size) {
  const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
  await user.click(selects[0]);
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: String(size) }));
}

describe('Waitlist rows per page reset', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue({ rows: [makeVeteran()], total_rows: 212 });
    window.history.pushState({}, '', '/waitlist');
    installMatchMedia(false);
  });

  test('does not fetch again after the URL page catches up to the rows-per-page reset', async () => {
    mockWaitlistQuery({ type: 'veterans', page: '1' });
    const user = userEvent.setup();
    const { rerender } = render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    api.getWaitlist.mockClear();

    await chooseRowsPerPage(user, 25);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(1);
    });
    expect(api.getWaitlist).toHaveBeenCalledWith({
      type: 'veterans',
      offset: 0,
      limit: 25,
    });

    mockWaitlistQuery({ type: 'veterans', page: '0' });
    rerender(<WaitlistView />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    });
    expect(api.getWaitlist).toHaveBeenCalledTimes(1);
  });

  test('does not fetch the previous page when Next is clicked before the reset URL lands', async () => {
    mockWaitlistQuery({ type: 'veterans', page: '1' });
    const user = userEvent.setup();
    render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    api.getWaitlist.mockClear();

    await chooseRowsPerPage(user, 25);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(1);
    });

    await user.click(screen.getAllByRole('button', { name: /go to next page/i })[0]);

    expect(api.getWaitlist).toHaveBeenCalledTimes(1);
    expect(api.getWaitlist).toHaveBeenCalledWith({
      type: 'veterans',
      offset: 0,
      limit: 25,
    });
  });

  test('follows a later URL page when back or forward replaces a pending reset', async () => {
    mockWaitlistQuery({ type: 'veterans', page: '1' });
    const user = userEvent.setup();
    const { rerender } = render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    api.getWaitlist.mockClear();

    await chooseRowsPerPage(user, 25);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(1);
    });

    mockWaitlistQuery({ type: 'veterans', page: '2' });
    rerender(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 50,
        limit: 25,
      });
    });
  });
});
