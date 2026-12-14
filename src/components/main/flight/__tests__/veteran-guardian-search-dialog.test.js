import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { renderWithUser } from '@/test/render-with-user';
import { VeteranGuardianSearchDialog } from '@/components/main/flight/veteran-guardian-search-dialog';

jest.mock('@/lib/api', () => ({
  api: {
    search: jest.fn(),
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
    api.search.mockReset();
    api.search.mockResolvedValue(guardianResults);
  });

  test('separates similar guardians and prompts volunteers to verify identity', async () => {
    const user = userEvent.setup();

    renderWithUser(
      <VeteranGuardianSearchDialog
        open
        onClose={jest.fn()}
        onApply={jest.fn()}
        veteran={{ name_first: 'Taylor', name_last: 'Veteran' }}
      />
    );

    await user.type(screen.getByPlaceholderText('Search by guardian last name...'), 'Quinn');

    await waitFor(() => expect(api.search).toHaveBeenCalled());
    expect(await screen.findByText('Similar matches (1)')).toBeInTheDocument();
    expect(screen.getByText('Close spelling or phonetic matches')).toBeInTheDocument();
    expect(screen.getByText('Similar')).toBeInTheDocument();
    expect(screen.getByText('Verify DOB & city before selecting')).toBeInTheDocument();
  });
});
