import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import Page from '@/app/(main)/flights/details/page';
import { api } from '@/lib/api';
import { renderWithUser } from '@/test/render-with-user';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-missing' : null),
  }),
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

function rejectFlightLoad(status, message) {
  const error = new Error(message);
  error.status = status;
  api.getFlight.mockRejectedValue(error);
  api.getFlightDetails.mockRejectedValue(error);
  api.getFlightAssignments.mockRejectedValue(error);
}

async function renderError() {
  renderWithUser(<Page />);
  await waitFor(() => {
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
}

describe('Flight load error state (#344)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('offers Back to Flights when the flight cannot be found', async () => {
    const user = userEvent.setup();
    rejectFlightLoad(404, 'Flight not found');
    await renderError();

    expect(screen.getByRole('heading', { name: 'Flight not found' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to Flights' }));
    expect(mockPush).toHaveBeenCalledWith('/search-flights');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  test('offers Back to Flights and Retry when the flight request fails on the server', async () => {
    const user = userEvent.setup();
    rejectFlightLoad(500, 'Server error');
    await renderError();

    expect(screen.getByRole('heading', { name: "Couldn't load this flight" })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to Flights' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(api.getFlight).toHaveBeenCalledTimes(2);
  });
});
