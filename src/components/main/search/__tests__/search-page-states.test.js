import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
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

jest.mock('@/lib/flights', () => ({
  getFlights: () => [],
  formatFlightNameForDisplay: (name) => name,
  ensureFlightPrefix: (name) => name,
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';
import { SearchPageView } from '@/components/main/search/search-page-view';
import { responsiveToken } from '@/test/theme-render';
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

const quinnResult = {
  rows: [
    {
      id: 'person-quinn',
      value: {
        id: 'person-quinn',
        name: 'Casey',
        lastname: 'Quinn',
        type: 'Veteran',
        phone: '555-0100',
        flight: 'None',
        status: 'Active',
        pairing: 'None',
        appdate: '2024-03-01',
      },
    },
  ],
  total_rows: 1,
};

const exactAndSimilarResults = {
  rows: [
    {
      id: 'person-casey-quinn',
      value: {
        id: 'person-casey-quinn',
        name: 'Casey',
        lastname: 'Quinn',
        type: 'Veteran',
        phone: '555-0100',
        flight: 'None',
        status: 'Active',
        pairing: 'None',
        appdate: '2024-03-01',
      },
    },
    {
      id: 'person-alex-qinn',
      value: {
        id: 'person-alex-qinn',
        name: 'Alex',
        lastname: 'Qinn',
        type: 'Guardian',
        phone: '555-0101',
        flight: 'None',
        status: 'Active',
        pairing: 'None',
        appdate: '2024-03-02',
      },
    },
  ],
  total_rows: 2,
};

describe('Search page error and empty states (#336)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.search.mockReset();
    toast.error.mockClear();
    stubMatchMedia(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    window.history.pushState({}, '', '/search');
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test.each([
    ['desktop', false],
    ['phone', true],
  ])('keeps a load failure visible as an inline alert on %s', async (_label, matches) => {
    stubMatchMedia(matches);
    api.search.mockRejectedValue(failure(500));

    renderWithUser(<SearchPageView />);

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    expect(alert).toHaveClass('MuiAlert-colorError');
    expect(alert).not.toHaveAttribute('aria-label');
    expect(alert).toHaveAttribute('aria-labelledby');
    expect(within(alert).queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('retries and clears the alert when the next search succeeds', async () => {
    const user = userEvent.setup();
    api.search.mockRejectedValueOnce(failure(500)).mockResolvedValueOnce(quinnResult);

    renderWithUser(<SearchPageView />);

    const alert = await screen.findByRole('alert', { name: /couldn.?t load/i });
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /Casey/i })).toBeInTheDocument();
    expect(api.search).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test.each([403, 404])('does not offer Try again for a %s response', async (status) => {
    api.search.mockRejectedValue(failure(status));
    renderWithUser(<SearchPageView />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('shows the shared compact denial for a 403 without permission names', async () => {
    api.search.mockRejectedValue(failure(403));
    renderWithUser(<SearchPageView />, { permissions: ['records:read'] });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("You don't have access to this page");
    expect(alert).toHaveTextContent('To request access, contact an SSHF administrator.');
    expect(alert).not.toHaveTextContent(/records:read|localhost/i);
    expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test.each([
    ['desktop', false],
    ['phone', true],
  ])('offers Clear filters inside the empty state on %s when a last name matches nobody', async (_label, matches) => {
    stubMatchMedia(matches);
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });

    renderWithUser(<SearchPageView />);

    const empty = await screen.findByRole('status', { name: /No results match these filters/i });
    expect(empty).not.toHaveAttribute('aria-label');
    expect(empty).toHaveAttribute('aria-labelledby');
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalled();
    });
    expect(String(mockReplace.mock.calls.at(-1)[0])).not.toContain('lastName');
    expect(screen.getByRole('textbox', { name: 'Search by last name or phone' })).toHaveFocus();
  });

  test('shows an unfiltered empty state with no Clear filters', async () => {
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    renderWithUser(<SearchPageView />);

    const empty = await screen.findByRole('status', { name: /No results found/i });
    expect(empty).not.toHaveTextContent(/match these filters/i);
    expect(within(empty).queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('treats the default Active status as unfiltered', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Active' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    renderWithUser(<SearchPageView />);

    const empty = await screen.findByRole('status', { name: /No results found/i });
    expect(empty).not.toHaveTextContent(/match these filters/i);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  test('keeps the empty state hidden while search is loading', async () => {
    let resolveSearch;
    api.search.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve;
        })
    );
    renderWithUser(<SearchPageView />);

    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByText('0 results')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: /No results found/i })).not.toBeInTheDocument();

    resolveSearch({ rows: [], total_rows: 0 });

    expect(await screen.findByRole('status', { name: /No results found/i })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  test('groups exact results before similar results and lets volunteers hide similar matches', async () => {
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue(exactAndSimilarResults);

    renderWithUser(<SearchPageView />);

    expect(await screen.findByText('1 exact · 1 similar matches')).toBeInTheDocument();
    expect(screen.getByText('Similar matches (1)')).toBeInTheDocument();
    expect(screen.getByText('Close spelling or phonetic matches')).toBeInTheDocument();
    expect(screen.getByText('Similar')).toBeInTheDocument();
    expect(screen.getByText('Quinn', { selector: 'strong' })).toBeInTheDocument();
    const tableRows = screen.getAllByRole('row');
    expect(tableRows.findIndex((row) => row.textContent.includes('Casey Quinn'))).toBeLessThan(
      tableRows.findIndex((row) => row.textContent.includes('Alex Qinn'))
    );

    const exactOnlyToggle = screen.getByRole('button', { name: /Exact only/i });
    expect(exactOnlyToggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(exactOnlyToggle);

    expect(exactOnlyToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Similar matches (1)')).not.toBeInTheDocument();
    expect(screen.queryByText('Alex')).not.toBeInTheDocument();
  });

  test('keeps grouped results and a 44px Exact only target in the mobile card view', async () => {
    stubMatchMedia(true);
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue(exactAndSimilarResults);

    renderWithUser(<SearchPageView />);

    const exactOnlyToggle = await screen.findByRole('button', { name: /Exact only/i });
    expect(responsiveToken(exactOnlyToggle, 'min-height').xs).toBe('44px');
    expect(responsiveToken(exactOnlyToggle, 'min-height').md).toBe('40px');
    expect(screen.getByRole('link', { name: /Casey Quinn/ })).toBeInTheDocument();
    expect(screen.getByText('Similar matches (1)')).toBeInTheDocument();
    expect(screen.getByText('Similar')).toBeInTheDocument();
  });

  test('shows a fallback banner when every returned result is similar', async () => {
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({
      rows: [exactAndSimilarResults.rows[1]],
      total_rows: 1,
    });

    renderWithUser(<SearchPageView />);

    expect(
      await screen.findByText("No exact matches for 'Quinn' — showing 1 similar matches")
    ).toBeInTheDocument();
    expect(await screen.findByText('1 results')).toBeInTheDocument();

    const exactOnlyToggle = screen.getByRole('button', { name: /Exact only/i });
    await user.click(exactOnlyToggle);

    expect(await screen.findByText('0 results')).toBeInTheDocument();
    expect(
      screen.getByText("No exact matches for 'Quinn' — Exact only is on. Turn it off to see 1 similar match.")
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await user.click(exactOnlyToggle);

    expect(screen.getByText("No exact matches for 'Quinn' — showing 1 similar matches")).toBeInTheDocument();
    expect(await screen.findByText('1 results')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
