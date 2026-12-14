import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';
import { renderWithUser } from '@/test/render-with-user';
import { GuardianPairingDialog } from '@/components/main/guardian/guardian-pairing-dialog';

jest.mock('@/lib/api', () => ({
  api: {
    searchVeterans: jest.fn(),
    getVeteran: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  },
}));

describe('GuardianPairingDialog', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    api.searchVeterans.mockResolvedValue([
      { id: 'vet-200', name: 'Taylor Veteran', city: 'Springfield', flight: 'May 2026' },
    ]);
    api.getVeteran.mockResolvedValue({
      _id: 'vet-200',
      name: { first: 'Taylor', last: 'Veteran' },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function setup(overrides = {}) {
    const onApply = jest.fn();
    const onClose = jest.fn();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    renderWithUser(
      <GuardianPairingDialog
        open
        onClose={onClose}
        onApply={onApply}
        currentPairings={[{ id: 'vet-100', name: 'Existing Veteran' }]}
        preferenceNotes="WWII preferred"
        {...overrides}
      />
    );

    return { user, onApply, onClose };
  }

  test('searches, selects a veteran, and applies the updated pairing list', async () => {
    const { user, onApply, onClose } = setup();

    expect(screen.getByText(/WWII preferred/)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Search veterans by last name/i), 'Tay');
    jest.advanceTimersByTime(300);

    expect(await screen.findByText('Taylor Veteran')).toBeInTheDocument();
    await user.click(screen.getByText('Taylor Veteran'));

    await user.click(screen.getByRole('button', { name: /Apply \(2\)/i }));

    expect(onApply).toHaveBeenCalledWith([
      { id: 'vet-100', name: 'Existing Veteran' },
      { id: 'vet-200', name: 'Taylor Veteran' },
    ]);
    expect(onClose).toHaveBeenCalled();
  });

  test('shows a no-results message after a search with no matches', async () => {
    api.searchVeterans.mockResolvedValue([]);
    const { user } = setup();

    await user.type(screen.getByPlaceholderText(/Search veterans by last name/i), 'ZZZ');
    jest.advanceTimersByTime(300);

    expect(await screen.findByText(/No veterans found matching/i)).toBeInTheDocument();
  });

  test('surfaces a toast when veteran search fails', async () => {
    api.searchVeterans.mockRejectedValue(new Error('search down'));
    const { user } = setup();

    await user.type(screen.getByPlaceholderText(/Search veterans by last name/i), 'Tay');
    jest.advanceTimersByTime(300);

    await waitFor(() => {
      expect(screen.getByText(/No veterans found matching/i)).toBeInTheDocument();
    });
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Veteran search failed. Try again.');
    expect(toast.error.mock.calls[0][0]).not.toMatch(/search down/);
  });

  test('auto-adds a veteran from session storage and clears the key', async () => {
    sessionStorage.setItem('pairingVeteranId', 'vet-200');

    setup();

    await waitFor(() => {
      expect(api.getVeteran).toHaveBeenCalledWith('vet-200');
    });
    expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/Taylor Veteran/));
    expect(sessionStorage.getItem('pairingVeteranId')).toBeNull();
  });
});