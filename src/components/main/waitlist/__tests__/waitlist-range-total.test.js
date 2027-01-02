import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

function mockWaitlistQuery({ type = 'veterans', page = null } = {}) {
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

const casey = {
  id: 'vet-quinn',
  name: 'Casey Quinn',
  age: 78,
  city: 'Oak Park',
  appdate: '2024-03-01',
  birth_date: '1946-01-02',
  prefs: 'Prefers an aisle seat.',
  status: 'Active',
  vet_type: 'Korea',
  group: '100-1',
  pairings: [{ id: 'grd-morgan', name: 'Riley Morgan' }],
};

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

async function chooseRowsPerPage(user, size) {
  const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
  await user.click(selects[0]);
  await screen.findByRole('listbox');
  await user.click(screen.getByRole('option', { name: String(size) }));
}

describe('Waitlist range total (#332)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockWaitlistQuery();
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue({ rows: [casey], total_rows: 112 });
    window.history.pushState({}, '', '/waitlist');
  });

  test.each([
    ['desktop', false, 1280],
    ['mobile', true, 390],
  ])('shows the API total in the %s range label as 1–25 of 112', async (_label, compact, width) => {
    installMatchMedia(compact);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });

    const user = userEvent.setup();
    render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    await chooseRowsPerPage(user, 25);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 0,
        limit: 25,
      });
    });
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const nextName = compact ? 'Next' : /go to next page/i;
    const ranges = screen.getAllByRole('button', { name: nextName }).map((button) => {
      const region = button.closest('.MuiTablePagination-root');
      if (!region) {
        throw new Error('Expected the page button to sit inside a pagination region');
      }
      return region;
    });
    expect(ranges).toHaveLength(2);
    expect(within(ranges[0]).getByText('1–25 of 112')).toBeInTheDocument();
    expect(within(ranges[1]).getByText('1–25 of 112')).toBeInTheDocument();
  });

  test.each([
    ['desktop', false, 1280],
    ['mobile', true, 390],
  ])('shows the API total in the %s range label as 26–50 of 112 on page 2', async (_label, compact, width) => {
    installMatchMedia(compact);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });

    const user = userEvent.setup();
    const { rerender } = render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    await chooseRowsPerPage(user, 25);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 0,
        limit: 25,
      });
    });
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const nextName = compact ? 'Next' : /go to next page/i;
    await user.click(screen.getAllByRole('button', { name: nextName })[0]);
    mockWaitlistQuery({ page: '1' });
    rerender(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 25,
        limit: 25,
      });
    });
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const ranges = screen.getAllByRole('button', { name: nextName }).map((button) => {
      const region = button.closest('.MuiTablePagination-root');
      if (!region) {
        throw new Error('Expected the page button to sit inside a pagination region');
      }
      return region;
    });
    expect(ranges).toHaveLength(2);
    expect(within(ranges[0]).getByText('26–50 of 112')).toBeInTheDocument();
    expect(within(ranges[1]).getByText('26–50 of 112')).toBeInTheDocument();
  });
});
