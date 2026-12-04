import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { GuardianEditForm } from '../guardian-edit-form';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useNavigationBack } from '@/hooks/use-navigation-back';

jest.mock('@/lib/api');
jest.mock('next/navigation');
jest.mock('@/hooks/use-navigation-back', () => ({
  useNavigationBack: jest.fn(() => jest.fn()),
}));
jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' },
  }),
}));

/**
 * Issue #278: hide unused guardian waiver checkboxes, including Medical
 * Release Signed. Keep Waiver Received (flight.waiver). Saving must still
 * send the hidden values.
 */
describe('Guardian legacy waiver checkboxes (issue #278)', () => {
  jest.setTimeout(15000);

  const guardian = {
    _id: 'grd-hidden-waivers',
    _rev: '1-waiver',
    type: 'Guardian',
    name: { first: 'Nina', middle: '', last: 'Ng', nickname: '' },
    address: {
      street: '2 Oak',
      city: 'Madison',
      state: 'WI',
      zip: '53703',
      county: 'Dane',
      phone_day: '555-0101',
      phone_eve: '',
      phone_mbl: '',
      email: 'nina.ng@example.com',
    },
    birth_date: '1952-04-04',
    gender: 'F',
    occupation: 'Teacher',
    app_date: '2024-01-01',
    notes: { service: 'N', other: '' },
    medical: {
      level: 'A',
      food_restriction: 'None',
      can_push: false,
      can_lift: false,
      limitations: '',
      experience: '',
      release: true,
      form: false,
    },
    flight: {
      status: 'Active',
      id: '',
      group: '',
      bus: '',
      seat: '',
      waiver: true,
      vaccinated: false,
      training: 'None',
      training_complete: false,
      training_see_doc: false,
      training_notes: '',
      status_note: '',
      mediaWaiver: true,
      infection_test: false,
      nofly: false,
      booksOrdered: 0,
      confirmed_date: '',
      confirmed_by: '',
      paid: false,
      exempt: false,
      history: [],
    },
    call: {
      assigned_to: '',
      notes: '',
      fm_number: '',
      how_heard_about: 'Unknown',
      email_sent: false,
      history: [],
    },
    emerg_contact: { name: '', relation: '', address: { phone: '', email: '' } },
    veteran: { pref_notes: '', pairings: [] },
    shirt: { size: 'M' },
    apparel: {
      item: 'None',
      jacket_size: 'None',
      shirt_size: 'None',
      delivery: 'None',
      date: '',
      by: '',
      notes: '',
    },
    accommodations: {
      hotel_name: '',
      room_type: 'None',
      arrival_date: '',
      departure_date: '',
      arrival_time: '',
      arrival_flight: '',
      attend_banquette: false,
      banquette_guest: '',
      departure_time: '',
      departure_flight: '',
      notes: '',
    },
    metadata: { created_at: '', created_by: '', updated_at: '', updated_by: '' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    sessionStorage.clear();
    useRouter.mockReturnValue({ push: jest.fn(), back: jest.fn() });
    useNavigationBack.mockReturnValue(jest.fn());
    api.updateGuardian = jest.fn().mockResolvedValue({ ...guardian, _rev: '2-waiver' });
  });

  test('hides Media Waiver and Medical Release Signed, keeps Waiver Received, and saves the hidden values unchanged', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={guardian} />);

    expect(screen.getByRole('checkbox', { name: 'Waiver Received' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Medical Form Completed' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Medical Form Completed' })).not.toBeChecked();

    expect(screen.queryByRole('checkbox', { name: 'Media Waiver' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Medical Release Signed' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-hidden-waivers',
        expect.objectContaining({
          flight: expect.objectContaining({
            waiver: true,
            mediaWaiver: true,
          }),
          medical: expect.objectContaining({
            release: true,
            form: false,
          }),
        })
      );
    });
  });
});
