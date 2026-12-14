import React from 'react';
import { screen, waitFor } from '@testing-library/react';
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

const mockGetFlights = jest.fn(() => []);

jest.mock('@/lib/flights', () => {
  const actual = jest.requireActual('@/lib/flights');
  return {
    ...actual,
    getFlights: (...args) => mockGetFlights(...args),
  };
});

jest.mock('@/lib/api', () => ({
  api: {
    search: jest.fn(),
  },
}));

jest.mock('@/config', () => ({
  config: { site: { name: 'SSHF' } },
}));

import { api } from '@/lib/api';
import Page from '@/app/(main)/search/page';
import { renderWithUser } from '@/test/render-with-user';

function installDesktop() {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
}

describe('Search page', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockSearchParamsGet.mockImplementation(() => null);
    mockGetFlights.mockReturnValue([]);
    api.search.mockReset();
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    window.history.pushState({}, '', '/search');
    installDesktop();
  });

  test('renders the unified search toolbar and no separate Phone filter', async () => {
    renderWithUser(<Page />);

    expect(await screen.findByPlaceholderText('Search by last name or phone')).toBeInTheDocument();
    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    const flightSelect = screen.getByRole('combobox', { name: 'Flight' });
    expect(statusSelect).toHaveTextContent('Status: Active');
    expect(flightSelect).toHaveTextContent('Flight: All flights');
    expect(flightSelect).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('button', { name: 'Remove Status: Active' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Filters/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Phone')).not.toBeInTheDocument();
  });

  test('shows a Status chip when a non-default status is selected', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));

    renderWithUser(<Page />);

    expect(await screen.findByRole('button', { name: 'Remove Status: Flown' })).toBeInTheDocument();
  });

  test('shows Clear all for a search term even when filters are at their defaults', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Lincoln' : null));

    renderWithUser(<Page />);

    expect(await screen.findByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search by last name or phone')).toHaveValue('Lincoln');
  });

  test('Clear all resets the search filters', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));
    window.history.pushState({}, '', '/search?status=Flown');
    const user = userEvent.setup();
    renderWithUser(<Page />);

    await user.click(await screen.findByRole('button', { name: 'Clear all' }));

    expect(mockReplace).toHaveBeenCalledWith('/search', { scroll: false });
  });

  test('Clear all empties typed text when the URL started empty', async () => {
    let params = new URLSearchParams();
    mockSearchParamsGet.mockImplementation((key) => params.get(key));
    mockReplace.mockImplementation((url) => {
      const raw = String(url);
      if (raw === '/search') {
        params = new URLSearchParams();
        return;
      }
      const query = raw.startsWith('?') ? raw.slice(1) : raw;
      params = new URLSearchParams(query);
    });

    const user = userEvent.setup();
    renderWithUser(<Page />);

    const input = await screen.findByPlaceholderText('Search by last name or phone');
    await user.type(input, 'smith');
    expect(input).toHaveValue('smith');

    await user.click(await screen.findByRole('button', { name: 'Clear all' }));

    expect(input).toHaveValue('');
    expect(mockReplace).toHaveBeenCalledWith('/search', { scroll: false });
  });

  test('renders loaded flights as a direct labeled dropdown', async () => {
    mockGetFlights.mockReturnValue([{ _id: 'f1', name: 'SSHF-Test02' }]);

    renderWithUser(<Page />);

    const flightSelect = await screen.findByRole('combobox', { name: 'Flight' });
    expect(flightSelect).toBeEnabled();
    expect(flightSelect).toHaveTextContent('All flights');
  });

  test('does not flicker when typing after the URL catches up', async () => {
    mockReplace.mockImplementation((url) => {
      const query = String(url).startsWith('?') ? String(url).slice(1) : String(url);
      const params = new URLSearchParams(query.includes('=') ? query : '');
      mockSearchParamsGet.mockImplementation((key) => params.get(key));
    });

    const user = userEvent.setup();
    renderWithUser(<Page />);

    const input = await screen.findByPlaceholderText('Search by last name or phone');
    await user.type(input, 'smi');
    await waitFor(() => {
      expect(mockReplace.mock.calls.some((call) => String(call[0]).includes('lastName=smi'))).toBe(true);
    });

    await user.type(input, 'th');
    expect(input).toHaveValue('smith');
    await waitFor(() => {
      expect(input).toHaveValue('smith');
    });
    expect(input).not.toHaveValue('smi');
    expect(input).not.toHaveValue('smit');
  });

  test('keeps phone digits visible in the input while routing to phoneNum', async () => {
    const user = userEvent.setup();
    renderWithUser(<Page />);

    const searchInput = await screen.findByPlaceholderText('Search by last name or phone');
    await user.type(searchInput, '5551');

    expect(searchInput).toHaveValue('5551');
    await waitFor(() => {
      const replaceCalls = mockReplace.mock.calls.map((call) => String(call[0]));
      expect(replaceCalls.some((url) => url.includes('phoneNum=5551'))).toBe(true);
      expect(replaceCalls.find((url) => url.includes('phoneNum=5551'))).not.toContain('lastName=');
    });
  });

  test('routes a 3+ digit search term to phoneNum and removes lastName', async () => {
    const user = userEvent.setup();
    renderWithUser(<Page />);

    const searchInput = await screen.findByPlaceholderText('Search by last name or phone');
    await user.type(searchInput, '414');

    await waitFor(() => {
      const replaceCalls = mockReplace.mock.calls.map((call) => call[0]);
      expect(replaceCalls.some((url) => String(url).includes('phoneNum=414'))).toBe(true);
      expect(replaceCalls.find((url) => String(url).includes('phoneNum=414'))).not.toContain('lastName=');
    });
  });

  test('typing in last name clears phoneNum from URL', async () => {
    mockSearchParamsGet.mockImplementation((key) => {
      if (key === 'phoneNum') return '414817';
      return null;
    });

    const user = userEvent.setup();
    renderWithUser(<Page />);

    const lastNameInput = screen.getByPlaceholderText('Search by last name or phone');
    await user.type(lastNameInput, 'S');

    await waitFor(() => {
      const replaceCalls = mockReplace.mock.calls.map((call) => String(call[0]));
      expect(replaceCalls.some((url) => !url.includes('phoneNum='))).toBe(true);
    });
  });

  test('allows continued typing in last name after phone filter was active', async () => {
    mockSearchParamsGet.mockImplementation((key) => {
      if (key === 'phoneNum') return '414817';
      return null;
    });

    const user = userEvent.setup();
    renderWithUser(<Page />);

    const lastNameInput = screen.getByPlaceholderText('Search by last name or phone');
    expect(lastNameInput).toHaveValue('');
    await user.type(lastNameInput, 'Smi');

    expect(lastNameInput).toHaveValue('Smi');
  });

  test('sets status to All when a flight is chosen while status is Active', async () => {
    mockGetFlights.mockReturnValue([{ _id: 'f1', name: 'SSHF-May2026' }]);
    const user = userEvent.setup();
    renderWithUser(<Page />);

    await screen.findByText('0 results');
    await user.click(screen.getByRole('combobox', { name: 'Flight' }));
    await user.click(await screen.findByRole('option', { name: 'May2026' }));

    await waitFor(() => {
      expect(String(mockReplace.mock.calls.at(-1)[0])).toContain('flight=May2026');
    });
    expect(String(mockReplace.mock.calls.at(-1)[0])).toContain('status=All');
  });
});