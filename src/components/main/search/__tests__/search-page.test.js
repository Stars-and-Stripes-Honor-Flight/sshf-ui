import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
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
    mockReplace.mockClear();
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
    expect(screen.getByText('Status:')).toHaveStyle({ fontWeight: '500' });
    expect(screen.getByText('Active')).toHaveStyle({ fontWeight: '600' });
    expect(await screen.findByRole('button', { name: 'Remove Status: Active' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Filters/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Phone')).not.toBeInTheDocument();
  });

  test('shows a Status chip when a non-default status is selected', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));

    renderWithUser(<Page />);

    expect(await screen.findByRole('button', { name: 'Remove Status: Flown' })).toBeInTheDocument();
  });

  test('keeps a last-name search in the field and offers Clear', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Lincoln' : null));

    renderWithUser(<Page />);

    expect(await screen.findByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search by last name or phone')).toHaveValue('Lincoln');
  });

  test('Clear resets the search filters and returns focus to the field', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));
    window.history.pushState({}, '', '/search?status=Flown');
    const user = userEvent.setup();
    renderWithUser(<Page />);

    await user.click(await screen.findByRole('button', { name: 'Clear' }));

    expect(mockReplace).toHaveBeenCalledWith('/search', { scroll: false });
    expect(screen.getByRole('textbox', { name: 'Search by last name or phone' })).toHaveFocus();
  });

  test('renders loaded flights as a direct labeled dropdown', async () => {
    mockGetFlights.mockReturnValue([{ _id: 'f1', name: 'SSHF-Test02' }]);

    renderWithUser(<Page />);

    const flightSelect = await screen.findByRole('combobox', { name: 'Flight' });
    expect(flightSelect).toBeEnabled();
    expect(flightSelect).toHaveTextContent('All flights');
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

  test('does not treat fewer than 3 digits as a phone search', async () => {
    const user = userEvent.setup();
    renderWithUser(<Page />);

    await user.type(await screen.findByPlaceholderText('Search by last name or phone'), '41');

    await waitFor(() => {
      const replaceCalls = mockReplace.mock.calls.map((call) => String(call[0]));
      expect(replaceCalls.some((url) => url.includes('lastName=41'))).toBe(true);
    });
    const replaceCalls = mockReplace.mock.calls.map((call) => String(call[0]));
    expect(replaceCalls.some((url) => url.includes('phoneNum='))).toBe(false);
  });

  test('shows a phone search from the URL and replaces it when a name is typed', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'phoneNum' ? '414817' : null));
    window.history.pushState({}, '', '/search?phoneNum=414817');

    const user = userEvent.setup();
    renderWithUser(<Page />);

    const lastNameInput = await screen.findByPlaceholderText('Search by last name or phone');
    expect(lastNameInput).toHaveValue('414817');
    await user.clear(lastNameInput);
    await user.type(lastNameInput, 'Smi');

    expect(lastNameInput).toHaveValue('Smi');
    await waitFor(() => {
      const replaceCalls = mockReplace.mock.calls.map((call) => String(call[0]));
      expect(replaceCalls.some((url) => url.includes('lastName=Smi') && !url.includes('phoneNum='))).toBe(true);
    });
  });
});
