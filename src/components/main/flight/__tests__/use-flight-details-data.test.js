import { renderHook, waitFor } from '@testing-library/react';

import { api } from '@/lib/api';

import { useFlightDetailsData } from '../use-flight-details-data';

jest.mock('@/lib/api', () => ({
  api: {
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    getFlight: jest.fn(),
  },
}));

describe('useFlightDetailsData', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    api.getFlightDetails.mockResolvedValue({ flight: { name: 'May 2026' }, pairs: [] });
    api.getFlightAssignments.mockResolvedValue({ veterans: [] });
    api.getFlight.mockResolvedValue({ _id: 'flight-214', name: 'May 2026' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('loads details, assignments, and the flight document together', async () => {
    const { result } = renderHook(() => useFlightDetailsData('flight-214'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.getFlightDetails).toHaveBeenCalledWith('flight-214');
    expect(api.getFlightAssignments).toHaveBeenCalledWith('flight-214');
    expect(api.getFlight).toHaveBeenCalledWith('flight-214');
    expect(result.current.flightData.flight.name).toBe('May 2026');
    expect(result.current.error).toBeNull();
  });

  test('refreshRoster reloads details and assignments without the flight document', async () => {
    const { result } = renderHook(() => useFlightDetailsData('flight-214'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    api.getFlightDetails.mockClear();
    api.getFlightAssignments.mockClear();
    api.getFlight.mockClear();

    await result.current.refreshRoster();

    expect(api.getFlightDetails).toHaveBeenCalledTimes(1);
    expect(api.getFlightAssignments).toHaveBeenCalledTimes(1);
    expect(api.getFlight).not.toHaveBeenCalled();
  });
});
