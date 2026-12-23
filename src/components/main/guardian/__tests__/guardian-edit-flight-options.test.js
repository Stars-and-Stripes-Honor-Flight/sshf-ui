import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { clearFlights, setFlightsCache } from '@/lib/flights';
import { GuardianEditForm } from '../guardian-edit-form';

jest.mock('@/lib/api');
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));
jest.mock('@/hooks/use-navigation-back', () => ({
  useNavigationBack: jest.fn(() => jest.fn()),
}));
jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));
jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));
jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: {
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
    },
  }),
}));

const minimalGuardian = {
  _id: 'grd-flight-options-1',
  _rev: '1-abc',
  type: 'Guardian',
  name: { first: 'Jane', middle: '', last: 'Smith', nickname: '' },
  address: {
    street: '456 Oak Ave',
    city: 'Springfield',
    state: 'IL',
    zip: '62701',
    county: 'Sangamon',
    phone_day: '555-123-4567',
    phone_eve: '',
    phone_mbl: '',
    email: 'jane.smith@example.com',
  },
  birth_date: '1985-03-15',
  gender: 'F',
  weight: '140',
  occupation: 'Teacher',
  app_date: '2024-01-01',
  notes: { service: 'N', other: '' },
  medical: { level: 'A', food_restriction: 'None', limitations: '', experience: '' },
  flight: { status: 'Active', id: '', group: '', bus: '', seat: '', history: [] },
  call: { assigned_to: '', notes: '', fm_number: '', history: [] },
  emerg_contact: { name: 'Bob Smith', relation: 'Spouse', address: { phone: '555-999-8888' } },
  veteran: { pref_notes: '', pairings: [], history: [] },
  shirt: { size: 'M' },
  apparel: { item: 'Both', jacket_size: 'M', shirt_size: 'M', delivery: 'Training' },
  accommodations: {},
};

function openAssignedFlightSelect() {
  const hiddenInput = document.querySelector('[name="flight.id"]');
  const selectDisplay = hiddenInput.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
  fireEvent.mouseDown(selectDisplay);
  return screen.getByRole('listbox');
}

describe('GuardianEditForm assigned flight options (#487)', () => {
  beforeEach(() => {
    localStorage.clear();
    clearFlights({ notify: false });
  });

  afterEach(() => {
    clearFlights({ notify: false });
  });

  test('populates assigned flight dropdown reactively when flights load into memory after mount', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={minimalGuardian} />);

    const initialListbox = openAssignedFlightSelect();
    expect(within(initialListbox).getAllByRole('option').map((opt) => opt.textContent)).toEqual(['No Flight']);
    await user.keyboard('{Escape}');

    act(() => {
      setFlightsCache([
        { _id: 'f1', name: 'SSHF-May2027', flight_date: '2027-05-01', completed: false },
        { _id: 'f2', name: 'SSHF-Oct2025', flight_date: '2025-10-01', completed: true },
      ]);
    });

    const updatedListbox = openAssignedFlightSelect();
    const mayOption = within(updatedListbox).getByRole('option', { name: 'May2027' });
    const octOption = within(updatedListbox).getByRole('option', { name: 'Oct2025 (Completed)' });

    expect(mayOption).not.toHaveAttribute('aria-disabled', 'true');
    expect(octOption).toHaveAttribute('aria-disabled', 'true');
  });
});
