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

import { getFlights, formatFlightNameForDisplay, ensureFlightPrefix } from '@/lib/flights';

const mockGetFlights = jest.fn(() => []);

jest.mock('@/lib/flights', () => ({
  getFlights: (...args) => mockGetFlights(...args),
  formatFlightNameForDisplay: jest.fn((name) => name),
  ensureFlightPrefix: jest.fn((name) => name),
}));

jest.mock('@/config', () => ({
  config: { site: { name: 'SSHF' } },
}));

jest.mock('@/components/core/table/api-table', () => ({
  ApiTable: ({ filters }) => (
    <div data-testid="api-table">
      {filters
        .filter((f) => !f.hidden)
        .map((f) => (
          <span key={f.property}>{f.propertyFriendlyName}</span>
        ))}
    </div>
  ),
}));

import Page from '@/app/(main)/search/page';
import { renderWithUser } from '@/test/render-with-user';

describe('Search page', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    mockGetFlights.mockReturnValue([]);
  });

  test('renders the unified search toolbar and no separate Phone filter', async () => {
    renderWithUser(<Page />);

    expect(await screen.findByPlaceholderText('Search by last name or phone')).toBeInTheDocument();
    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    const flightSelect = screen.getByRole('combobox', { name: 'Flight' });
    expect(statusSelect).toHaveTextContent('Status: Active');
    expect(flightSelect).toHaveTextContent('Flight: All flights');
    expect(flightSelect).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Status:')).toHaveStyle({ fontWeight: '700' });
    expect(screen.getByText('Active')).toHaveStyle({ fontWeight: '700' });
    expect(screen.queryByText('Status: Active')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    expect(screen.queryByText('Phone')).not.toBeInTheDocument();
  });

  test('shows a Status chip when a non-default status is selected', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));

    renderWithUser(<Page />);

    expect(await screen.findByText('Status: Flown')).toBeInTheDocument();
  });

  test('shows Clear all for a search term even when filters are at their defaults', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Lincoln' : null));

    renderWithUser(<Page />);

    expect(await screen.findByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search by last name or phone')).toHaveValue('Lincoln');
  });

  test('Clear all resets the search filters', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));
    const user = userEvent.setup();
    renderWithUser(<Page />);

    await user.click(await screen.findByRole('button', { name: 'Clear all' }));

    expect(mockReplace).toHaveBeenCalledWith('/search', { scroll: false });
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
      expect(replaceCalls.some((url) => url.includes('phoneNum=414'))).toBe(true);
      expect(replaceCalls.find((url) => url.includes('phoneNum=414'))).not.toContain('lastName=');
    }, { timeout: 1000 });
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
      const replaceCalls = mockReplace.mock.calls.map((call) => call[0]);
      expect(replaceCalls.some((url) => !url.includes('phoneNum='))).toBe(true);
    }, { timeout: 1000 });
  });

  test('allows continued typing in last name after phone filter was active', async () => {
    mockSearchParamsGet.mockImplementation((key) => {
      if (key === 'phoneNum') return '414817';
      return null;
    });

    const user = userEvent.setup();
    renderWithUser(<Page />);

    const lastNameInput = screen.getByPlaceholderText('Search by last name or phone');
    await user.type(lastNameInput, 'Smi');

    expect(lastNameInput).toHaveValue('Smi');
  });
});
