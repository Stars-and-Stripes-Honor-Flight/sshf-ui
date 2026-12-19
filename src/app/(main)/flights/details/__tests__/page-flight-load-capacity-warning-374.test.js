import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

import Page from '../page';
import { openAssignmentsTab } from '../test-fixtures/flight-details-navigation';
import {
  FlightDetailsPageUnderTest,
  resetFlightDetailsNavigationMock,
} from '@/test/flight-details-navigation-mock';

beforeEach(() => {
  resetFlightDetailsNavigationMock('flight-demo-374');
});

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-demo-374');
});

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    addVeteransToFlight: jest.fn(),
    runReport: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

function flightDocument(overrides = {}) {
  return {
    _id: 'flight-demo-374',
    _rev: '1-demo',
    type: 'Flight',
    name: 'SSHF-Demo Flight',
    flight_date: '2027-03-01',
    capacity: 40,
    completed: false,
    ...overrides,
  };
}

describe('Flight details waitlist load capacity warning (#374)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    localStorage.clear();

    api.getFlight.mockResolvedValue(flightDocument());
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'SSHF-Demo Flight',
        flight_date: '2027-03-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 28,
        guardians: 24,
        veteransConfirmed: 20,
        guardiansConfirmed: 18,
        remaining: 10,
      },
    });
    api.addVeteransToFlight.mockResolvedValue({ added: 3 });
  });

  async function openAddWaitlistDialog(user) {
    render(<FlightDetailsPageUnderTest Page={Page} />);
    await openAssignmentsTab(user);
    await user.click(await screen.findByRole('button', { name: 'Add Veterans from Waitlist' }));
    return screen.findByRole('dialog', { name: 'Add Veterans from Waitlist' });
  }

  test('calls the API immediately for a small load without an extra confirmation', async () => {
    const user = userEvent.setup();
    await openAddWaitlistDialog(user);
    const countInput = screen.getByLabelText('Number of Veterans');
    await user.clear(countInput);
    await user.type(countInput, '3');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(api.addVeteransToFlight).toHaveBeenCalledWith('flight-demo-374', 3);
    });
    expect(screen.queryByRole('dialog', { name: 'Large waitlist load' })).not.toBeInTheDocument();
    expect(toast.success).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
    });
  });

  test('shows a warning and only calls the API after Continue anyway', async () => {
    const user = userEvent.setup();
    await openAddWaitlistDialog(user);
    const countInput = screen.getByLabelText('Number of Veterans');
    await user.clear(countInput);
    await user.type(countInput, '6');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(api.addVeteransToFlight).not.toHaveBeenCalled();
    expect(await screen.findByRole('dialog', { name: 'Large waitlist load' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue anyway' }));

    await waitFor(() => {
      expect(api.addVeteransToFlight).toHaveBeenCalledWith('flight-demo-374', 6);
    });
    expect(toast.success).toHaveBeenCalled();
  });
});