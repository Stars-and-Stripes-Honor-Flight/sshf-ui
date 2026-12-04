import React from 'react';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightCreateForm } from '../flight-create-form';
import { api } from '@/lib/api';
import { refreshFlights } from '@/lib/flights';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/core/toaster';

jest.mock('@/lib/api');
jest.mock('@/lib/flights', () => ({
  refreshFlights: jest.fn(),
}));
jest.mock('next/navigation');
jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const RAW_TYPE_ERROR = /expected number, received string/i;

describe('FlightCreateForm capacity (#370)', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useRouter.mockReturnValue({ push: mockPush });
    api.createFlight = jest.fn().mockResolvedValue({ _id: 'flight-demo-1' });
    refreshFlights.mockResolvedValue([]);
  });

  function fillNameAndDate(container, { name = 'Autumn Demo', flightDate = '2027-06-15' } = {}) {
    fireEvent.change(container.querySelector('input[name="name"]'), { target: { value: name } });
    fireEvent.change(container.querySelector('input[name="flight_date"]'), {
      target: { value: flightDate },
    });
  }

  function setCapacity(container, value) {
    fireEvent.change(container.querySelector('input[name="capacity"]'), { target: { value } });
  }

  async function submit() {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /create flight/i }));
    });
  }

  test.each([
    ['1', 1],
    ['150', 150],
    ['1000', 1000],
  ])('submits capacity %s as a number with an SSHF- name and completed false', async (typed, capacity) => {
    const { container } = render(<FlightCreateForm />);
    fillNameAndDate(container);
    setCapacity(container, typed);
    await submit();

    await waitFor(() => {
      expect(api.createFlight).toHaveBeenCalledTimes(1);
    });

    const payload = api.createFlight.mock.calls[0][0];
    expect(payload.capacity).toBe(capacity);
    expect(typeof payload.capacity).toBe('number');
    expect(payload.name).toBe('SSHF-Autumn Demo');
    expect(payload.completed).toBe(false);
    expect(screen.queryByText(RAW_TYPE_ERROR)).not.toBeInTheDocument();
  });

  test('empty capacity shows a required message and does not create a flight', async () => {
    const { container } = render(<FlightCreateForm />);
    fillNameAndDate(container);
    setCapacity(container, '');
    await submit();

    expect(await screen.findByText(/capacity is required/i)).toBeInTheDocument();
    expect(api.createFlight).not.toHaveBeenCalled();
    expect(screen.queryByText(RAW_TYPE_ERROR)).not.toBeInTheDocument();
  });

  test.each([
    ['0', 'Capacity must be at least 1'],
    ['-1', 'Capacity must be at least 1'],
    ['1001', 'Capacity cannot exceed 1000'],
    ['1.5', 'Capacity must be a whole number'],
  ])('capacity %s shows "%s" and does not create a flight', async (typed, message) => {
    const { container } = render(<FlightCreateForm />);
    fillNameAndDate(container);
    setCapacity(container, typed);
    await submit();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(api.createFlight).not.toHaveBeenCalled();
  });

  test('never shows the raw zod type error for valid, empty, or out-of-range capacity', async () => {
    const cases = ['1', '150', '', '0', '-1', '1001', '1.5'];

    for (const value of cases) {
      const { container, unmount } = render(<FlightCreateForm />);
      fillNameAndDate(container, { name: `Demo ${value || 'blank'}` });
      setCapacity(container, value);
      await submit();

      expect(screen.queryByText(RAW_TYPE_ERROR)).not.toBeInTheDocument();
      unmount();
    }
  });
});
