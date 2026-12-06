import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { VeteranEditForm } from '../veteran-edit-form';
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

/**
 * Issue #278: hide unused veteran waiver checkboxes. Keep Liability Waiver
 * Received (flight.waiver). Saving must still send the hidden values.
 */
describe('Veteran legacy waiver checkboxes (issue #278)', () => {
  jest.setTimeout(15000);

  const veteran = {
    _id: 'vet-hidden-waivers',
    _rev: '1-waiver',
    type: 'Veteran',
    name: { first: 'John', middle: 'A', last: 'Doe', nickname: '' },
    address: {
      street: '1 Main',
      city: 'Madison',
      state: 'WI',
      zip: '53703',
      county: 'Dane',
      phone_day: '555-0100',
      phone_mbl: '',
      phone_eve: '',
      email: 'john.doe@example.com',
    },
    service: { branch: 'Army', rank: 'E5', dates: '1965-1970', activity: '' },
    vet_type: 'Vietnam',
    birth_date: '1945-01-01',
    gender: 'M',
    app_date: '2024-01-01',
    medical: {
      level: '2',
      alt_level: '',
      food_restriction: 'None',
      limitations: '',
      review: '',
      usesCane: false,
      usesWalker: false,
      usesWheelchair: false,
      usesScooter: false,
      isWheelchairBound: false,
      requiresOxygen: false,
      examRequired: false,
      release: true,
      form: false,
    },
    flight: {
      status: 'Active',
      id: '',
      group: '',
      bus: '',
      seat: '',
      waiver: false,
      status_note: '',
      confirmed_date: '',
      confirmed_by: '',
      mediaWaiver: true,
      vaccinated: false,
      infection_test: false,
      nofly: false,
      history: [],
    },
    emerg_contact: { name: '', relation: '', address: { phone: '', email: '' } },
    alt_contact: { name: '', relation: '', address: { phone: '', email: '' } },
    guardian: { name: '', id: '', pref_notes: '' },
    mail_call: { name: '', relation: '', notes: '', received: false, adopt: false, address: { phone: '', email: '' } },
    call: { assigned_to: '', notes: '', fm_number: '', how_heard_about: 'Unknown', mail_sent: false, email_sent: false, history: [] },
    shirt: { size: 'L' },
    apparel: { jacket_size: '', delivery: '', item: '', shirt_size: '', date: '', by: '', notes: '' },
    media_newspaper_ok: 'No',
    media_interview_ok: 'No',
    accommodations: {
      hotel_name: '',
      room_type: 'None',
      arrival_date: '',
      departure_date: '',
      notes: '',
      arrival_time: '',
      arrival_flight: '',
      attend_banquette: false,
      banquette_guest: '',
      departure_time: '',
      departure_flight: '',
    },
    homecoming: { destination: '' },
    metadata: { created_at: '', created_by: '', updated_at: '', updated_by: '' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    sessionStorage.clear();
    useRouter.mockReturnValue({ push: jest.fn(), back: jest.fn() });
    useNavigationBack.mockReturnValue(jest.fn());
    api.updateVeteran = jest.fn().mockResolvedValue({ ...veteran, _rev: '2-waiver' });
  });

  test('hides Media Waiver Received and Medical Waiver Received, keeps Liability Waiver Received, and saves the hidden values unchanged', async () => {
    const user = userEvent.setup();
    render(<VeteranEditForm veteran={veteran} />);

    expect(screen.getByRole('checkbox', { name: 'Liability Waiver Received' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Liability Waiver Received' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Medical Form Received' })).toBeInTheDocument();

    expect(screen.queryByRole('checkbox', { name: 'Media Waiver Received' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Medical Waiver Received' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalledWith(
        'vet-hidden-waivers',
        expect.objectContaining({
          flight: expect.objectContaining({
            waiver: false,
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
