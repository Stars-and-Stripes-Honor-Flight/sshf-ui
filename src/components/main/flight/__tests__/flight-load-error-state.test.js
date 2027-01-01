import React from 'react';
import { screen, within } from '@testing-library/react';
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
  if (status != null) {
    error.status = status;
  }
  api.getFlight.mockRejectedValue(error);
  api.getFlightDetails.mockRejectedValue(error);
  api.getFlightAssignments.mockRejectedValue(error);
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
    renderWithUser(<Page />);

    const heading = await screen.findByRole('heading', { name: 'Flight not found' });
    const alert = screen.getByRole('alert');
    expect(alert).toContainElement(heading);
    await user.click(within(alert).getByRole('button', { name: 'Back to Flights' }));
    expect(mockPush).toHaveBeenCalledWith('/search-flights');
    expect(within(alert).queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  test('offers Back to Flights and Retry when the flight request fails on the server', async () => {
    const user = userEvent.setup();
    rejectFlightLoad(500, 'Server error');
    renderWithUser(<Page />);

    const heading = await screen.findByRole('heading');
    const alert = screen.getByRole('alert');
    expect(alert).toContainElement(heading);
    expect(within(alert).getByRole('button', { name: 'Back to Flights' })).toBeInTheDocument();
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(api.getFlight).toHaveBeenCalledTimes(2);
  });

  test('shows the shared compact denial when the flight load is forbidden', async () => {
    rejectFlightLoad(403, 'You do not have permission to do that. This action requires records:read.');
    renderWithUser(<Page />, { permissions: ['records:read'] });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("You don't have access to this page");
    expect(alert).toHaveTextContent('To request access, contact an SSHF administrator.');
    expect(alert).not.toHaveTextContent('records:read');
    expect(within(alert).queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    const heading = screen.getByRole('heading', { name: "You don't have access to this page" });
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
    expect(console.error.mock.calls.flat().some((arg) => arg instanceof Error)).toBe(false);
  });

  test('offers Retry when the flight request fails without a status', async () => {
    rejectFlightLoad(undefined, 'Network error');
    renderWithUser(<Page />);

    const heading = await screen.findByRole('heading');
    const alert = screen.getByRole('alert');
    expect(alert).toContainElement(heading);
    expect(within(alert).getByRole('button', { name: 'Back to Flights' })).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
