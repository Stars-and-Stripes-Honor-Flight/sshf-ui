import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { VeteranEditForm } from '../veteran-edit-form';

const mockPush = jest.fn();

jest.mock('@/lib/api', () => ({
  api: {
    updateVeteran: jest.fn(),
    getVeteran: jest.fn().mockResolvedValue({ _id: 'vet-sample', name: { first: 'Riley', last: 'Sample' } }),
    searchVeterans: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/hooks/use-navigation-back', () => ({
  useNavigationBack: () => jest.fn(),
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({ can: () => true, hasAccess: true, permissions: [] }),
}));

const veteran = {
  _id: 'vet-sample',
  _rev: '1-sample',
  type: 'Veteran',
  name: { first: 'Riley', middle: '', last: 'Sample', nickname: '' },
  address: {
    street: '10 Fictional Ave',
    city: 'Madison',
    state: 'WI',
    zip: '53703',
    county: 'Dane',
    phone_day: '608-555-0100',
    phone_mbl: '',
    email: 'riley.sample@example.com',
  },
  service: { branch: 'Army', rank: 'E5', dates: '1968-1970', activity: '' },
  vet_type: 'Vietnam',
  birth_date: '1948-04-02',
  gender: 'F',
  app_date: '2026-01-01',
};

describe('Veteran edit form unsaved changes (#338)', () => {
  test('asks before leaving when the form is dirty', async () => {
    const user = userEvent.setup();
    render(<VeteranEditForm veteran={veteran} />);

    const firstName = document.querySelector('input[name="name.first"]');
    await user.type(firstName, 'Q');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('heading', { name: 'Unsaved Changes' })).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
