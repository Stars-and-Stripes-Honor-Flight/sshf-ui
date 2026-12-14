import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';
import { renderWithUser } from '@/test/render-with-user';
import { VeteranGuardianSearchDialog } from '@/components/main/flight/veteran-guardian-search-dialog';

jest.mock('@/lib/api', () => ({
  api: {
    search: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
  },
}));

const guardianResults = {
  rows: [
    {
      id: 'guardian-casey-quinn',
      value: {
        id: 'guardian-casey-quinn',
        type: 'Guardian',
        name_first: 'Casey',
        name_last: 'Quinn',
        status: 'Active',
      },
    },
    {
      id: 'guardian-alex-qinn',
      value: {
        id: 'guardian-alex-qinn',
        type: 'Guardian',
        name_first: 'Alex',
        name_last: 'Qinn',
        status: 'Active',
      },
    },
  ],
};

describe('VeteranGuardianSearchDialog similar matches', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    api.search.mockReset();
    api.search.mockResolvedValue(guardianResults);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('searches, selects a guardian, and confirms the choice', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    renderWithUser(
      <VeteranGuardianSearchDialog
        open
        onClose={onClose}
        onApply={onApply}
        veteran={{ name_first: 'Taylor', name_last: 'Veteran' }}
      />
    );

    await user.type(screen.getByPlaceholderText('Search by guardian last name...'), 'Quinn');
    jest.advanceTimersByTime(300);

    expect(await screen.findByText('Similar matches (1)')).toBeInTheDocument();
    await user.click(screen.getByText('Quinn', { exact: false }));
    await user.click(screen.getByRole('button', { name: 'Select Guardian' }));

    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ id: 'guardian-casey-quinn' }));
    expect(onClose).toHaveBeenCalled();
  });

  test('shows an info message when the search returns no guardians', async () => {
    api.search.mockResolvedValue({ rows: [] });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    renderWithUser(
      <VeteranGuardianSearchDialog
        open
        onClose={jest.fn()}
        onApply={jest.fn()}
        veteran={{ name_first: 'Taylor', name_last: 'Veteran' }}
      />
    );

    await user.type(screen.getByPlaceholderText('Search by guardian last name...'), 'Nobody');
    jest.advanceTimersByTime(300);

    expect(await screen.findByText(/No guardians found matching/i)).toBeInTheDocument();
  });

  test('shows an empty state when guardian search fails', async () => {
    api.search.mockRejectedValue(new Error('search unavailable'));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    renderWithUser(
      <VeteranGuardianSearchDialog
        open
        onClose={jest.fn()}
        onApply={jest.fn()}
        veteran={{ name_first: 'Taylor', name_last: 'Veteran' }}
      />
    );

    await user.type(screen.getByPlaceholderText('Search by guardian last name...'), 'Quinn');
    jest.advanceTimersByTime(300);

    expect(await screen.findByText(/No guardians found matching/i)).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Search failed. Try again.');
    expect(toast.error.mock.calls[0][0]).not.toMatch(/search unavailable/);
  });

  test('separates similar guardians and prompts volunteers to verify identity', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    renderWithUser(
      <VeteranGuardianSearchDialog
        open
        onClose={jest.fn()}
        onApply={jest.fn()}
        veteran={{ name_first: 'Taylor', name_last: 'Veteran' }}
      />
    );

    await user.type(screen.getByPlaceholderText('Search by guardian last name...'), 'Quinn');
    jest.advanceTimersByTime(300);

    await waitFor(() => expect(api.search).toHaveBeenCalled());
    expect(await screen.findByText('Similar matches (1)')).toBeInTheDocument();
    expect(screen.getByText('Close spelling or phonetic matches')).toBeInTheDocument();
    expect(screen.getByText('Similar')).toBeInTheDocument();
    expect(screen.getByText('Verify DOB & city before selecting')).toBeInTheDocument();
  });
});
