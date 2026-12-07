import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { AdditionalDetailsSection } from '../additional-details-section';
import { ContactInfoSection } from '../contact-info-section';
import { VeteranEditForm } from '../veteran-edit-form';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { expectStackedFullWidth, field } from '@/components/main/shared/__tests__/grid-size';
import { api } from '@/lib/api';
import { renderWithUser } from '@/test/render-with-user';
import { responsiveToken } from '@/test/theme-render';
import { ThemeProvider } from '@mui/material/styles';
import { createTheme } from '@/styles/theme/create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    updateVeteran: jest.fn(),
    getVeteran: jest.fn(),
    searchVeterans: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const fictionalVeteran = {
  _id: 'veteran-riley-quinn',
  _rev: '1-fictional',
  type: 'Veteran',
  name: { first: 'Riley', middle: 'Q', last: 'Quinn', nickname: '' },
  address: {
    street: '100 Example Lane',
    city: 'Sampletown',
    state: 'WI',
    zip: '53703',
    county: 'Example County',
    phone_day: '608-555-0100',
    phone_mbl: '',
    phone_eve: '',
    email: 'riley.quinn@example.com',
  },
  service: { branch: 'Army', rank: 'E5', dates: '1968-1970', activity: 'Fictional unit' },
  vet_type: 'Vietnam',
  birth_date: '1948-04-02',
  gender: 'F',
  app_date: '2024-01-01',
  weight: '',
  medical: {
    level: '1',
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
    release: false,
    form: false,
  },
  flight: {
    status: 'Active',
    group: '',
    bus: '',
    seat: '',
    waiver: false,
    status_note: '',
    confirmed_date: '',
    confirmed_by: '',
    mediaWaiver: false,
    vaccinated: false,
    infection_test: false,
    nofly: false,
    history: [],
  },
  emerg_contact: {
    name: 'Avery Quinn',
    relation: 'Sibling',
    address: {
      street: '200 Example Lane',
      city: 'Sampletown',
      state: 'WI',
      zip: '53703',
      phone: '608-555-0199',
      phone_mbl: '',
      email: 'avery.quinn@example.com',
    },
  },
  guardian: { name: '', id: '', pref_notes: '', history: [] },
  mail_call: { name: '', relation: '', notes: '', received: false, adopt: false, address: { phone: '', email: '' } },
  call: { assigned_to: '', notes: '', fm_number: '', mail_sent: false, email_sent: false, history: [] },
  shirt: { size: 'L' },
  apparel: { jacket_size: 'L', delivery: '', item: '', shirt_size: 'L', date: '', by: '', notes: '' },
  media_newspaper_ok: '',
  media_interview_ok: '',
  accommodations: {},
  homecoming: { destination: '' },
  metadata: {},
};

function ContactHarness() {
  const { control, watch } = useForm({
    defaultValues: {
      emerg_contact: fictionalVeteran.emerg_contact,
      address: fictionalVeteran.address,
      guardian: fictionalVeteran.guardian,
    },
  });
  return (
    <ContactInfoSection
      control={control}
      errors={{}}
      veteran={fictionalVeteran}
      onOpenHistory={() => {}}
      watch={watch}
    />
  );
}

function ApparelHarness() {
  const { control } = useForm({
    defaultValues: {
      apparel: fictionalVeteran.apparel,
      shirt: fictionalVeteran.shirt,
      media_newspaper_ok: 'Unknown',
      media_interview_ok: 'Unknown',
      accommodations: { room_type: '' },
    },
  });
  return <AdditionalDetailsSection control={control} errors={{}} />;
}

describe('Veteran details mobile layout (#344)', () => {
  test('stacks emergency-contact fields in a single column below sm', () => {
    const { container } = render(<ContactHarness />);
    expectStackedFullWidth(field(container, 'emerg_contact.name'));
    expectStackedFullWidth(field(container, 'emerg_contact.relation'));
    expectStackedFullWidth(field(container, 'emerg_contact.address.street'));
    expectStackedFullWidth(field(container, 'emerg_contact.address.city'));
    expectStackedFullWidth(field(container, 'emerg_contact.address.state'));
  });

  test('stacks apparel fields in a single column below sm', () => {
    const { container } = render(<ApparelHarness />);
    expectStackedFullWidth(field(container, 'apparel.item'));
    expectStackedFullWidth(field(container, 'apparel.delivery'));
  });

  test('keeps the sticky Save bar available while the form is clean', () => {
    renderWithUser(<VeteranEditForm veteran={fictionalVeteran} />, {
      permissions: [PERMISSIONS.RECORDS_WRITE],
    });
    expect(screen.getByRole('region', { name: 'Save changes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  test('keeps the sticky Save bar available when the veteran is read-only', () => {
    renderWithUser(<VeteranEditForm veteran={fictionalVeteran} />, { permissions: [] });
    expect(screen.getByRole('region', { name: 'Save changes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  test('keeps a 44px Save control available before and after the form is dirty', () => {
    const { container } = renderWithUser(
      <ThemeProvider theme={theme}>
        <VeteranEditForm veteran={fictionalVeteran} />
      </ThemeProvider>,
      { permissions: [PERMISSIONS.RECORDS_WRITE] }
    );

    const saveBar = container.querySelector('[role="region"][aria-label="Save changes"]');
    const save = within(saveBar).getByRole('button', { name: 'Save Changes' });
    expect(responsiveToken(save, '--Button-minHeight')).toMatchObject({ xs: '44px', md: '40px' });

    const street = container.querySelector('input[name="address.street"]');
    fireEvent.change(street, { target: { value: '100 Example Lane Apt 4' } });

    expect(street.value).toBe('100 Example Lane Apt 4');
    expect(save).toBeEnabled();
    expect(responsiveToken(save, '--Button-minHeight')).toMatchObject({ xs: '44px', md: '40px' });
  });

  test('keeps the Save bar visible when saving fails', async () => {
    api.updateVeteran.mockRejectedValue(new Error('Network error'));
    const { container } = renderWithUser(<VeteranEditForm veteran={fictionalVeteran} />, {
      permissions: [PERMISSIONS.RECORDS_WRITE],
    });

    const saveBar = container.querySelector('[role="region"][aria-label="Save changes"]');
    const street = container.querySelector('input[name="address.street"]');
    fireEvent.change(street, { target: { value: '100 Example Lane Apt 4' } });
    fireEvent.click(within(saveBar).getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalled();
    });
    expect(within(saveBar).getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    expect(street.value).toContain('Apt 4');
  }, 30_000);

  test('shows the Save bar after the flight status changes', async () => {
    const { container } = renderWithUser(<VeteranEditForm veteran={fictionalVeteran} />, {
      permissions: [PERMISSIONS.RECORDS_WRITE],
    });

    const saveBar = container.querySelector('[role="region"][aria-label="Save changes"]');
    expect(within(saveBar).getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
    const flightStatusSelect = container.querySelector(
      '[role="combobox"][data-form-field-name="flight.status"]'
    );
    fireEvent.mouseDown(flightStatusSelect);

    const listbox = await waitFor(() => {
      const node = document.querySelector('[role="listbox"]');
      expect(node).not.toBeNull();
      return node;
    });
    fireEvent.click(within(listbox).getByRole('option', { name: 'Removed' }));

    expect(within(saveBar).getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
  }, 30_000);
});
