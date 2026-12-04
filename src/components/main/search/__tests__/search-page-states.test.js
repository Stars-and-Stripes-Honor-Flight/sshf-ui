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
import { SearchPageView } from '@/components/main/search/search-page-view';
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

describe('Search page error and empty states (#336)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.search.mockReset();
    stubDesktopMatchMedia();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('keeps a load failure visible as an inline alert on the search page', async () => {
    api.search.mockRejectedValue(new Error('ECONNREFUSED 10.0.0.8'));

    renderWithUser(<SearchPageView />);

    const alert = await screen.findByRole('alert', { name: /Couldn't load these results/i });
    expect(within(alert).queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
  });

  test('offers Clear filters inside the empty state when a last name matches nobody', async () => {
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });

    renderWithUser(<SearchPageView />);

    const empty = await screen.findByRole('status', { name: /No veterans match these filters/i });
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    expect(mockPush.mock.calls.at(-1)[0]).not.toContain('lastName');
  });
});
