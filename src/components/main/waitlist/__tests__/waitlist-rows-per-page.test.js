import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { getWaitlistParamsLimitMax } from '@/schemas/generated/getWaitlistParams.zod';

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

async function chooseRowsPerPage(user, size, index = 0) {
  const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
  expect(selects.length).toBeGreaterThan(index);
  await user.click(selects[index]);
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: String(size) }));
}

describe('Waitlist rows per page (#332)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue({ rows: [makeVeteran()], total_rows: 212 });
    window.history.pushState({}, '', '/waitlist');
    installMatchMedia(false);
  });

  test('shows 25, 50, and 100 as rows-per-page choices and keeps the default of 100', async () => {
    const user = userEvent.setup();
    render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
    expect(selects).toHaveLength(2);
    expect(selects[0]).toHaveTextContent('100');
    expect(selects[1]).toHaveTextContent('100');

    await user.click(selects[0]);
    const listbox = await screen.findByRole('listbox');
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['25', '50', '100']);
  });

  test.each([25, 50])('changing rows per page to %s refetches from the first page with that limit', async (size) => {
    mockWaitlistQuery({ type: 'veterans', page: '1' });
    const user = userEvent.setup();
    const { rerender } = render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    mockReplace.mockClear();
    api.getWaitlist.mockClear();

    await chooseRowsPerPage(user, size);

    expect(mockReplace).toHaveBeenCalledWith('?type=veterans&page=0', { scroll: false });

    mockWaitlistQuery({ type: 'veterans', page: '0' });
    rerender(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 0,
        limit: size,
      });
    });
    for (const [request] of api.getWaitlist.mock.calls) {
      expect(request.limit).toBeLessThanOrEqual(getWaitlistParamsLimitMax);
    }
  });

  test('the bottom rows-per-page control changes the page size the same way as the top control', async () => {
    const user = userEvent.setup();
    render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    mockReplace.mockClear();
    api.getWaitlist.mockClear();

    await chooseRowsPerPage(user, 50, 1);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 0,
        limit: 50,
      });
    });
  });
});
