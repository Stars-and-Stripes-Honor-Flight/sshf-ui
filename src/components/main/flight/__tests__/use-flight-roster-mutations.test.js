import { renderHook } from '@testing-library/react';

import { api } from '@/lib/api';

import { useFlightRosterMutations } from '../use-flight-roster-mutations';

jest.mock('@/lib/api', () => ({
  api: {
    updateVeteranSeat: jest.fn().mockResolvedValue({ ok: true }),
    getVeteran: jest.fn(),
    updateVeteran: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn() },
}));

describe('useFlightRosterMutations', () => {
  test('refreshes the roster once after a default person update', async () => {
    const refreshRoster = jest.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useFlightRosterMutations({ refreshRoster, setFlightData: jest.fn() })
    );

    await result.current.handleUpdatePerson('vet-1', 'Veteran', { flight: { seat: '12A' } });

    expect(api.updateVeteranSeat).toHaveBeenCalledWith('vet-1', '12A');
    expect(refreshRoster).toHaveBeenCalledTimes(1);
  });

  test('skips the roster refresh when the caller asks for refresh: false', async () => {
    const refreshRoster = jest.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useFlightRosterMutations({ refreshRoster, setFlightData: jest.fn() })
    );

    await result.current.handleUpdatePerson(
      'vet-1',
      'Veteran',
      { flight: { seat: '12A' } },
      { refresh: false }
    );

    expect(api.updateVeteranSeat).toHaveBeenCalledWith('vet-1', '12A');
    expect(refreshRoster).not.toHaveBeenCalled();
  });
});
