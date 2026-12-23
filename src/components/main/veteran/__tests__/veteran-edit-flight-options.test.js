import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { clearFlights, setFlightsCache } from '@/lib/flights';
import { VeteranEditForm } from '../veteran-edit-form';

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

const minimalVeteran = {
  _id: 'vet-flight-options-1',
  _rev: '1-abc',
  type: 'Veteran',
  name: { first: 'John', middle: '', last: 'Doe', nickname: '' },
  address: {
    street: '123 Main St',
    city: 'Anytown',
    state: 'WI',
    zip: '12345',
    county: 'Test County',
    phone_day: '555-1234',
    phone_mbl: '',
    phone_eve: '',
    email: 'john.doe@example.com',
  },
  service: { branch: 'Army', rank: 'E5', dates: '1965-1970', activity: 'Infantry' },
  vet_type: 'Vietnam',
  birth_date: '1945-01-01',
  gender: 'M',
  weight: '180',
  app_date: '2024-01-01',
  medical: { level: '2', alt_level: '2', food_restriction: 'None', limitations: '', review: '' },
  flight: { status: 'Active', id: '', group: '', bus: '', seat: '', history: [] },
  emerg_contact: { name: 'Jane Doe', relation: 'Spouse', address: { phone: '555-9999' } },
  alt_contact: { name: '', relation: '', address: {} },
  guardian: { name: '', id: '', pref_notes: '', history: [] },
  mail_call: { name: '', relation: '', notes: '', address: {} },
  call: { assigned_to: '', notes: '', fm_number: '', history: [] },
  shirt: { size: 'L' },
  apparel: { jacket_size: 'L', delivery: 'Home', item: 'Jacket' },
};

function openAssignedFlightSelect() {
  const hiddenInput = document.querySelector('[name="flight.id"]');
  const selectDisplay = hiddenInput.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
  fireEvent.mouseDown(selectDisplay);
  return screen.getByRole('listbox');
}

describe('VeteranEditForm assigned flight options (#487)', () => {
  beforeEach(() => {
    localStorage.clear();
    clearFlights({ notify: false });
  });

  afterEach(() => {
    clearFlights({ notify: false });
  });

  test('populates assigned flight dropdown reactively when flights load into memory after mount', async () => {
    const user = userEvent.setup();
    render(<VeteranEditForm veteran={minimalVeteran} />);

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
