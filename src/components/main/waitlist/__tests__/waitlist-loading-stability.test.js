import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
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

const riley = {
  id: 'vet-morgan',
  name: 'Riley Morgan',
  age: 81,
  city: 'Maple Grove',
  appdate: '2024-04-12',
  birth_date: '1943-08-19',
  prefs: 'Needs a window seat.',
  status: 'Active',
  vet_type: 'Vietnam',
  group: '200-2',
  pairings: [{ id: 'grd-quinn', name: 'Casey Quinn' }],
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

function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function showingSummary() {
  return screen.getByText(/showing \d/i);
}

function paginationRegions() {
  return screen.queryAllByRole('combobox', { name: /rows per page/i });
}

function listContainer() {
  return (
    screen.queryByRole('table') ||
    screen.queryByRole('list', { name: /waitlist/i }) ||
    screen.queryByRole('region', { name: /waitlist/i })
  );
}

function busyValue(container) {
  if (!container) {
    return null;
  }
  if (container.getAttribute('aria-busy') != null) {
    return container.getAttribute('aria-busy');
  }
  return container.closest('[aria-busy]')?.getAttribute('aria-busy') ?? null;
}

function expectRowChainVisible(link) {
  expect(link).toBeVisible();
  for (let node = link; node; node = node.parentElement) {
    expect(getComputedStyle(node).opacity).not.toBe('0');
  }
}

async function chooseRowsPerPage(user, size, index = 0) {
  const selects = screen.getAllByRole('combobox', { name: /rows per page/i });
  await user.click(selects[index]);
  await screen.findByRole('listbox');
  await user.click(screen.getByRole('option', { name: String(size) }));
}

describe('Waitlist loading stability (#332)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    window.history.pushState({}, '', '/waitlist');
    installMatchMedia(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  });

  test('keeps a reserved summary and pagination area on the initial load so the table does not shift', async () => {
    const pending = deferred();
    api.getWaitlist.mockImplementation(() => pending.promise);

    render(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalled();
    });

    const summary = screen.queryByText(/showing \d/i) || screen.getByText(/loading waitlist/i);
    expect(summary).toBeVisible();
    expect(paginationRegions()).toHaveLength(2);
    const list = listContainer();
    expect(list).toBeTruthy();
    expect(busyValue(list)).toBe('true');

    await act(async () => {
      pending.resolve({ rows: [casey], total_rows: 250 });
    });

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    expect(showingSummary()).toBeVisible();
    expect(paginationRegions()).toHaveLength(2);
    expect(busyValue(listContainer())).not.toBe('true');
  });

  test.each([
    ['Next', /go to next page/i, '0', '1'],
    ['Previous', /go to previous page/i, '1', '0'],
  ])(
    'keeps the summary, both pagination controls, and previous rows while %s is loading',
    async (_label, buttonName, startPage, nextPage) => {
      mockWaitlistQuery({ page: startPage });
      const pending = deferred();
      api.getWaitlist
        .mockResolvedValueOnce({ rows: [casey], total_rows: 250 })
        .mockImplementationOnce(() => pending.promise);

      const { rerender } = render(<WaitlistView />);
      expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
      const summary = showingSummary();
      const summaryText = summary.textContent;
      expect(summary).toBeVisible();
      expect(paginationRegions()).toHaveLength(2);

      const user = userEvent.setup();
      await user.click(screen.getAllByRole('button', { name: buttonName })[0]);
      mockWaitlistQuery({ page: nextPage });
      rerender(<WaitlistView />);

      await waitFor(() => {
        expect(api.getWaitlist).toHaveBeenCalledTimes(2);
      });

      expect(summary).toBeVisible();
      // Review asked for the captured summary text to stay unchanged during refetch.
      // eslint-disable-next-line jest-dom/prefer-to-have-text-content
      expect(summary.textContent).toBe(summaryText);
      expect(paginationRegions()).toHaveLength(2);
      expect(screen.getAllByRole('button', { name: /go to next page/i })).toHaveLength(2);
      expect(screen.getAllByRole('button', { name: /go to previous page/i })).toHaveLength(2);

      // WaitlistView keeps `entries` until the next response arrives, so the
      // previous page can stay on screen during the refetch instead of swapping
      // to a skeleton that would collapse the list.
      expectRowChainVisible(screen.getByRole('link', { name: 'Casey Quinn' }));

      const list = listContainer();
      expect(list).toBeTruthy();
      expect(busyValue(list)).toBe('true');

      await act(async () => {
        pending.resolve({ rows: [riley], total_rows: 250 });
      });

      expect(await screen.findByRole('link', { name: 'Riley Morgan' })).toBeInTheDocument();
      expect(busyValue(listContainer())).not.toBe('true');
      expect(showingSummary()).toBeVisible();
      expect(paginationRegions()).toHaveLength(2);
    }
  );

  test('keeps the summary, both pagination controls, and previous rows while a rows-per-page change is loading', async () => {
    const pending = deferred();
    api.getWaitlist
      .mockResolvedValueOnce({ rows: [casey], total_rows: 250 })
      .mockImplementationOnce(() => pending.promise);

    render(<WaitlistView />);
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    const summary = showingSummary();
    const summaryText = summary.textContent;

    const user = userEvent.setup();
    await chooseRowsPerPage(user, 50);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    });

    expect(summary).toBeVisible();
    // Review asked for the captured summary text to stay unchanged during refetch.
    // eslint-disable-next-line jest-dom/prefer-to-have-text-content
    expect(summary.textContent).toBe(summaryText);
    expect(paginationRegions()).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /go to next page/i })).toHaveLength(2);
    expectRowChainVisible(screen.getByRole('link', { name: 'Casey Quinn' }));
    expect(busyValue(listContainer())).toBe('true');

    await act(async () => {
      pending.resolve({ rows: [riley], total_rows: 250 });
    });

    expect(await screen.findByRole('link', { name: 'Riley Morgan' })).toBeInTheDocument();
    expect(busyValue(listContainer())).not.toBe('true');
  });
});
