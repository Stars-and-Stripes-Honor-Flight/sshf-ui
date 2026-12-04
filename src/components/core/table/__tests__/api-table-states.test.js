import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ApiTable } from '@/components/core/table/api-table';
import { api } from '@/lib/api';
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

describe('ApiTable error and empty states (#336)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.search.mockReset();
    stubDesktopMatchMedia();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('shows a persistent inline alert when the list fails to load', async () => {
    const failure = new Error('ECONNREFUSED 10.0.0.8');
    api.search.mockRejectedValue(failure);

    renderWithUser(
      <ApiTable
        entity="VeteransAndGuardians"
        entityFriendlyName="veterans"
        columns={columns}
        filters={filters}
        readyToFetch
      />
    );

    const alert = await screen.findByRole('alert', { name: /Couldn't load these results/i });
    expect(alert).not.toHaveTextContent('ECONNREFUSED');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('shows a filtered empty state whose Clear filters action drops the last name', async () => {
    const user = userEvent.setup();
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });

    renderWithUser(
      <ApiTable
        entity="VeteransAndGuardians"
        entityFriendlyName="veterans"
        columns={columns}
        filters={filters}
        readyToFetch
      />
    );

    const empty = await screen.findByRole('status', { name: /No veterans match these filters/i });
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    const url = mockPush.mock.calls.at(-1)[0];
    expect(url).not.toContain('lastName');
  });
});
