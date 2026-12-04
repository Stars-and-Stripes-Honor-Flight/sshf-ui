import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ApiTable } from '@/components/core/table/api-table';
import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';
import { renderWithUser } from '@/test/render-with-user';

const mockPush = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
    toString: () => '',
  }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    search: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

const columns = [{ field: 'name', name: 'Name', width: '160px' }];

const filters = [
  { property: 'lastName', propertyFriendlyName: 'Last Name', filterType: 'text', hidden: true },
  {
    property: 'status',
    propertyFriendlyName: 'Status',
    filterType: 'combo',
    options: [],
  },
];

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

function MobileCards({ rows = [] }) {
  return <div role="list">{rows.length} cards</div>;
}

function renderTable({ mobile = false } = {}) {
  stubMatchMedia(mobile);
  return renderWithUser(
    <ApiTable
      entity="VeteransAndGuardians"
      entityFriendlyName="results"
      columns={columns}
      filters={filters}
      readyToFetch
      mobileCardView={mobile ? <MobileCards /> : null}
    />
  );
}

function failure(status) {
  const error = new Error('ECONNREFUSED 10.0.0.8');
  if (status) {
    error.status = status;
  }
  return error;
}

const quinnRow = {
  id: 'person-quinn',
  value: {
    name: 'Casey Quinn',
    type: 'Veteran',
  },
};

describe('ApiTable error and empty states (#336)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.search.mockReset();
    toast.error.mockClear();
    stubMatchMedia(false);
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('shows a persistent inline alert when the list fails to load', async () => {
    api.search.mockRejectedValue(failure());
    renderTable();

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    expect(alert).toHaveClass('MuiAlert-colorError');
    expect(alert).not.toHaveAttribute('aria-label');
    expect(alert).toHaveAttribute('aria-labelledby');
    expect(alert).not.toHaveTextContent('ECONNREFUSED');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.queryByText(/of 100/)).not.toBeInTheDocument();
  });

  test('retries a server failure and clears the alert when the next load succeeds', async () => {
    const user = userEvent.setup();
    api.search.mockRejectedValueOnce(failure(500)).mockResolvedValueOnce({
      rows: [quinnRow],
      total_rows: 1,
    });
    renderTable();

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('cell', { name: 'Casey Quinn' })).toBeInTheDocument();
    expect(api.search).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test.each([403, 404])('does not offer Try again for a %s response', async (status) => {
    api.search.mockRejectedValue(failure(status));
    renderTable();

    const alert = await screen.findByRole('alert');
    expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('shows the same alert when search returns no response', async () => {
    api.search.mockResolvedValue(null);
    renderTable();

    expect(await screen.findByRole('alert', { name: /couldn.?t load/i })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('keeps the empty state hidden until loading finishes', async () => {
    let resolveSearch;
    api.search.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve;
        })
    );
    renderTable();

    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    resolveSearch({ rows: [], total_rows: 0 });

    expect(await screen.findByRole('status', { name: /no results/i })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  test('shows an unfiltered empty state with no Clear filters', async () => {
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    renderTable();

    const empty = await screen.findByRole('status', { name: /no results/i });
    expect(empty).not.toHaveAttribute('aria-label');
    expect(empty).toHaveAttribute('aria-labelledby');
    expect(empty).not.toHaveTextContent(/match these filters/i);
    expect(within(empty).queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('treats the default Active status as unfiltered', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Active' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    renderTable();

    const empty = await screen.findByRole('status', { name: /no results/i });
    expect(empty).not.toHaveTextContent(/match these filters/i);
    expect(within(empty).queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('shows a filtered empty state whose Clear filters action drops the last name', async () => {
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    renderTable();

    const empty = await screen.findByRole('status', { name: /No .* match these filters/i });
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    expect(mockPush.mock.calls.at(-1)[0]).not.toContain('lastName');
  });

  test('shows the load alert on a phone when the card view is used', async () => {
    api.search.mockRejectedValue(failure(500));
    renderTable({ mobile: true });

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('list')).toBeInTheDocument();
  });

  test('shows the filtered empty state on a phone when the card view is used', async () => {
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    renderTable({ mobile: true });

    const empty = await screen.findByRole('status', { name: /No .* match these filters/i });
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));
    expect(mockPush).toHaveBeenCalled();
    expect(screen.getByRole('list')).toBeInTheDocument();
  });
});
