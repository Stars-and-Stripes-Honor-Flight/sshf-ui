import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { GuardianEditForm } from '../guardian-edit-form';

const mockPush = jest.fn();

jest.mock('@/lib/api', () => ({
  api: {
    updateGuardian: jest.fn(),
    getGuardian: jest.fn(),
    searchGuardians: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/hooks/use-navigation-back', () => ({
  useNavigationBack: () => jest.fn(),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' } }),
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({ can: () => true, hasAccess: true, permissions: [] }),
}));

const guardian = {
  _id: 'guardian-sample',
  _rev: '1-sample',
  type: 'Guardian',
  name: { first: 'Jordan', middle: '', last: 'Example', nickname: '' },
  address: {
    street: '20 Fictional Ave',
    city: 'Madison',
    state: 'WI',
    zip: '53703',
    phone_day: '608-555-0142',
    email: 'jordan.example@example.com',
  },
  birth_date: '1980-02-02',
  gender: 'M',
};

describe('Guardian edit form unsaved changes (#338)', () => {
  test('asks before leaving when the form is dirty', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={guardian} />);

    const firstName = document.querySelector('input[name="name.first"]');
    await user.type(firstName, 'Q');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('heading', { name: 'Unsaved Changes' })).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
