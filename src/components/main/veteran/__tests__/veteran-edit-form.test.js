import React from 'react';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { VeteranEditForm } from '../veteran-edit-form';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/core/toaster';
import { useNavigationBack } from '@/hooks/use-navigation-back';

// Mock dependencies
jest.mock('@/lib/api');
jest.mock('next/navigation');
jest.mock('@/hooks/use-navigation-back', () => ({
  useNavigationBack: jest.fn(() => jest.fn())
}));
jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn()
  }
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

describe('VeteranEditForm - Update Functionality', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
  });

    
  const mockPush = jest.fn();
  const mockBack = jest.fn();
  const mockUpdateVeteran = jest.fn();
  const mockGetVeteran = jest.fn();
  const mockSearchVeterans = jest.fn();
  const mockHandleGoBack = jest.fn();
  
  // Mock veteran data with all required fields
  const mockVeteran = {
    _id: 'test-veteran-123',
    _rev: '1-abc123def456',
    type: 'Veteran',
    name: {
      first: 'John',
      middle: 'A',
      last: 'Doe',
      nickname: 'Johnny'
    },
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'WI',
      zip: '12345',
      county: 'Test County',
      phone_day: '555-1234',
      phone_mbl: '555-5678',
      phone_eve: '',
      email: 'john.doe@example.com'
    },
    service: {
      branch: 'Army',
      rank: 'E5',
      dates: '1965-1970',
      activity: 'Infantry'
    },
    vet_type: 'Vietnam',
    birth_date: '1945-01-01',
    gender: 'M',
    weight: '180',
    app_date: '2024-01-01',
    medical: {
      level: '2',
      alt_level: '3',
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
      form: false
    },
    flight: {
      status: 'Active',
      group: 'TestGroup',
      bus: 'Alpha1',
      seat: 'A1',
      waiver: false,
      status_note: 'Original status note',
      confirmed_date: '2024-01-15',
      confirmed_by: 'Test User',
      mediaWaiver: false,
      vaccinated: true,
      infection_test: true,
      nofly: false,
      history: [
        {
          id: '2024-01-01T00:00:00Z',
          change: 'Initial status set'
        }
      ]
    },
    emerg_contact: {
      name: 'Jane Doe',
      relation: 'Spouse',
      address: {
        phone: '555-9999',
        phone_eve: '',
        phone_mbl: '555-8888',
        email: 'jane.doe@example.com',
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '12345'
      }
    },
    alt_contact: {
      name: 'Bob Doe',
      relation: 'Son',
      address: {
        phone: '555-7777',
        phone_eve: '',
        phone_mbl: '555-6666',
        email: 'bob.doe@example.com',
        street: '456 Oak Ave',
        city: 'Othertown',
        state: 'WI',
        zip: '54321'
      }
    },
    guardian: {
      name: 'Guardian Name',
      id: 'guardian-123',
      pref_notes: 'Guardian notes',
      history: [
        {
          id: '2024-01-01T00:00:00Z',
          change: 'Paired to veteran'
        }
      ]
    },
    mail_call: {
      name: 'Mail Call Contact',
      relation: 'Friend',
      notes: 'Mail call notes',
      received: false,
      adopt: false,
      address: {
        phone: '555-5555',
        email: 'mailcall@example.com'
      }
    },
    call: {
      assigned_to: 'Call Center Staff',
      notes: 'Call notes',
      fm_number: '12345',
      mail_sent: false,
      email_sent: false,
      history: [
        {
          id: '2024-01-01T00:00:00Z',
          change: 'Initial call assignment'
        }
      ]
    },
    shirt: {
      size: 'L'
    },
    apparel: {
      jacket_size: 'L',
      delivery: 'Home',
      item: 'Jacket',
      shirt_size: 'L',
      date: '2024-01-01',
      by: 'Staff Member',
      notes: 'Apparel notes'
    },
    media_newspaper_ok: 'Yes',
    media_interview_ok: 'No',
    accommodations: {
      hotel_name: 'Test Hotel',
      room_type: 'Single',
      arrival_date: '2024-01-15',
      departure_date: '2024-01-17',
      notes: 'Accommodation notes',
      arrival_time: '14:00',
      arrival_flight: 'AA123',
      attend_banquette: true,
      banquette_guest: 'Guest Name',
      departure_time: '16:00',
      departure_flight: 'AA456'
    },
    homecoming: {
      destination: 'Home Airport'
    },
    metadata: {
      created_at: '2024-01-01T00:00:00Z',
      created_by: 'System',
      updated_at: '2024-01-01T00:00:00Z',
      updated_by: 'System'
    }
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    
    // Clear sessionStorage
    sessionStorage.clear();
    
    // Setup mocks
    useRouter.mockReturnValue({
      push: mockPush,
      back: mockBack
    });
    useNavigationBack.mockReturnValue(mockHandleGoBack);
    
    // Mock window.history.length
    Object.defineProperty(window, 'history', {
      value: { length: 2 },
      writable: true
    });
    
    // Set up sessionStorage for navigation back hook
    sessionStorage.setItem('previousPage', 'guardian-details');
    
    api.updateVeteran = mockUpdateVeteran;
    api.getVeteran = mockGetVeteran;
    api.searchVeterans = mockSearchVeterans;
    
    // Mock pairing dialog API methods
    mockGetVeteran.mockResolvedValue({
      _id: 'vet-123',
      name: { first: 'John', last: 'Veteran' }
    });
    mockSearchVeterans.mockResolvedValue([]);
    
    mockUpdateVeteran.mockResolvedValue({
      ...mockVeteran,
      _rev: '2-xyz789abc123', // New revision after update
      metadata: {
        created_at: '2024-01-01T00:00:00Z',
        created_by: 'System',
        updated_at: '2024-01-15T12:00:00Z',
        updated_by: 'Test User'
      }
    });
  });

  test('matches the mobility level color in the veteran header without an icon', () => {
    const veteran = {
      ...mockVeteran,
      medical: { ...mockVeteran.medical, level: '3.5' },
    };

    render(<VeteranEditForm veteran={veteran} />);

    const levelChip = screen.getByText('Medical Level: 3.5').closest('.MuiChip-root');
    expect(levelChip).toHaveClass('MuiChip-colorError');
    expect(levelChip.querySelector('svg')).not.toBeInTheDocument();
  });

  test('updates section history button counts from the save response without reloading', async () => {
    const veteranNoCallHistory = {
      ...mockVeteran,
      call: {
        ...mockVeteran.call,
        assigned_to: '',
        history: [],
      },
    };
    mockUpdateVeteran.mockResolvedValue({
      ...veteranNoCallHistory,
      _rev: '2-history',
      call: {
        ...veteranNoCallHistory.call,
        assigned_to: 'Casey',
        history: [
          {
            id: '2026-03-01T12:00:00.000Z',
            change: 'changed assigned caller from:  to: Casey by: tester',
          },
        ],
      },
    });

    const user = userEvent.setup();
    render(<VeteranEditForm veteran={veteranNoCallHistory} />);

    const callSection = document.getElementById('call-center-section');
    expect(within(callSection).getByRole('button', { name: /history/i })).toHaveTextContent(/history \(0\)/i);

    const [assignedInput] = within(callSection).getAllByRole('textbox');
    fireEvent.change(assignedInput, { target: { value: 'Casey' } });
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateVeteran).toHaveBeenCalled();
    });

    expect(within(callSection).getByRole('button', { name: /history/i })).toHaveTextContent(/history \(1\)/i);
  });

  test('renders initial fields, submits complete payload without metadata or history, and stays on page with success toast', async () => {
    const user = userEvent.setup();
    render(<VeteranEditForm veteran={mockVeteran} />);

    expect(document.querySelector('input[name="call.fm_number"]')).toHaveValue('12345');

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(mockUpdateVeteran).toHaveBeenCalledWith(
        'test-veteran-123',
        expect.objectContaining({
          _id: 'test-veteran-123',
          _rev: '1-abc123def456',
          type: 'Veteran',
        })
      );
      expect(toast.success).toHaveBeenCalledWith('Veteran updated successfully');
    });

    const payload = mockUpdateVeteran.mock.calls[0][1];
    expect(payload).not.toHaveProperty('metadata');
    expect(payload.call).toEqual(expect.objectContaining({ how_heard_about: 'Unknown' }));
    expect(payload.flight).not.toHaveProperty('history');
    expect(payload.guardian).not.toHaveProperty('history');
    expect(payload.call).not.toHaveProperty('history');
    expect(payload._rev).toBe('1-abc123def456');
    expect(payload.type).toBe('Veteran');
    expect(payload).toHaveProperty('_id');
    expect(payload).toHaveProperty('_rev');
    expect(payload).toHaveProperty('type');
    expect(payload).toHaveProperty('name');
    expect(payload).toHaveProperty('address');
    expect(payload).toHaveProperty('service');
    expect(payload).toHaveProperty('flight');
    expect(payload).toHaveProperty('medical');
    expect(payload.flight.status_note).toBe('Original status note');
    expect(payload.name.first).toBe('John');
    expect(payload.service.branch).toBe('Army');
    expect(payload.vet_type).toBe('Vietnam');
    expect(payload.flight.status).toBe('Active');
    expect(mockHandleGoBack).not.toHaveBeenCalled();
  });

  test('includes call.fm_number in save payload when FM # is edited', async () => {
    const user = userEvent.setup();
    render(<VeteranEditForm veteran={mockVeteran} />);

    const fmInput = document.querySelector('input[name="call.fm_number"]');
    fireEvent.change(fmInput, { target: { value: '16' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      const payload = mockUpdateVeteran.mock.calls[0][1];
      expect(payload.call).toEqual(expect.objectContaining({ fm_number: '16' }));
    });
  });

  test('handles API errors gracefully', async () => {
    const user = userEvent.setup();
    const errorMessage = 'API Error: Update failed';
    mockUpdateVeteran.mockRejectedValue(new Error(errorMessage));
    
    render(<VeteranEditForm veteran={mockVeteran} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledTimes(1);
    });
    expect(toast.error).toHaveBeenCalledWith(`Failed to update veteran: ${errorMessage}`);
    expect(mockHandleGoBack).not.toHaveBeenCalled();
  });

  test('shows one toast when a save is forbidden', async () => {
    const user = userEvent.setup();
    const error = new Error('You do not have permission to do that. This action requires records:write.');
    error.status = 403;
    mockUpdateVeteran.mockRejectedValue(error);

    render(<VeteranEditForm veteran={mockVeteran} />);

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledTimes(1);
    });
    expect(toast.error).toHaveBeenCalledTimes(1);
    const toastMessage = toast.error.mock.calls[0][0];
    expect(toastMessage).toMatch(/don't have access to this page/i);
    expect(toastMessage).toMatch(/contact an SSHF administrator/i);
    expect(toastMessage).not.toMatch(/records:write/);
  });

  test('updates _rev state when veteran prop changes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<VeteranEditForm veteran={mockVeteran} />);

    const updatedVeteran = {
      ...mockVeteran,
      _rev: '3-newrevision123',
    };

    rerender(<VeteranEditForm veteran={updatedVeteran} />);
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateVeteran).toHaveBeenCalledWith(
        'test-veteran-123',
        expect.objectContaining({ _rev: '3-newrevision123' })
      );
    });
  });
});

describe('VeteranEditForm - Flown/Deceased lock', () => {
  const mockHandleGoBack = jest.fn();

  const baseVeteran = {
    _id: 'test-veteran-123',
    _rev: '1-abc123def456',
    type: 'Veteran',
    name: { first: 'John', middle: '', last: 'Doe', nickname: '' },
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'WI',
      zip: '12345',
      county: '',
      phone_day: '555-1234',
      phone_mbl: '555-5678',
      phone_eve: '',
      email: 'john.doe@example.com',
    },
    service: { branch: 'Army', rank: 'E5', dates: '1965-1970', activity: 'Infantry' },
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
      release: false,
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
      mediaWaiver: false,
      vaccinated: false,
      infection_test: false,
      nofly: false,
      history: [],
    },
    emerg_contact: {
      name: '',
      relation: '',
      address: { phone: '', phone_mbl: '', email: '', street: '', city: '', state: '', zip: '' },
    },
    alt_contact: {
      name: '',
      relation: '',
      address: { phone: '', phone_mbl: '', email: '', street: '', city: '', state: '', zip: '' },
    },
    guardian: { name: '', id: '', pref_notes: '' },
    mail_call: {
      name: '',
      relation: '',
      notes: '',
      received: false,
      adopt: false,
      address: { phone: '', email: '' },
    },
    call: {
      assigned_to: '',
      notes: '',
      how_heard_about: 'Unknown',
      mail_sent: false,
      email_sent: false,
      history: [],
    },
    shirt: { size: '' },
    apparel: {
      jacket_size: '',
      delivery: '',
      item: '',
      shirt_size: '',
      date: '',
      by: '',
      notes: '',
    },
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
    metadata: {
      created_at: '2024-01-01T00:00:00Z',
      created_by: 'System',
      updated_at: '2024-01-01T00:00:00Z',
      updated_by: 'System',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    sessionStorage.clear();
    useRouter.mockReturnValue({ push: jest.fn(), back: jest.fn() });
    useNavigationBack.mockReturnValue(mockHandleGoBack);
    Object.defineProperty(window, 'history', {
      value: { length: 2 },
      writable: true,
    });
    api.updateVeteran = jest.fn().mockResolvedValue({
      ...baseVeteran,
      flight: { ...baseVeteran.flight, status: 'Deceased' },
      _rev: '2-newrev',
    });
  });

  test('keeps Save enabled after changing status to Deceased and persists the change', async () => {
    const user = userEvent.setup();
    render(<VeteranEditForm veteran={baseVeteran} />);

    const flightSection = document.getElementById('flight-section');
    const [statusSelect] = within(flightSection).getAllByRole('combobox');
    expect(statusSelect).toBeEnabled();

    fireEvent.mouseDown(statusSelect);
    await user.click(screen.getByRole('option', { name: 'Deceased' }));

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);

    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalledWith(
        'test-veteran-123',
        expect.objectContaining({
          flight: expect.objectContaining({ status: 'Deceased' }),
        })
      );
    });
  });

  test('locks controls, dims labels, and disables copy buttons for Deceased veterans without pending changes', () => {
    const deceasedVeteran = {
      ...baseVeteran,
      flight: { ...baseVeteran.flight, status: 'Deceased' },
    };

    render(<VeteranEditForm veteran={deceasedVeteran} />);

    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    const flightSection = document.getElementById('flight-section');
    expect(within(flightSection).getAllByRole('combobox')[0]).toBeEnabled();

    const mailCallLabel = screen
      .getByRole('checkbox', { name: /mail call received/i })
      .closest('.MuiFormControlLabel-root');
    expect(mailCallLabel).toHaveClass('Mui-disabled');

    const caneLabel = screen.getByRole('checkbox', { name: /cane/i }).closest('.MuiFormControlLabel-root');
    expect(caneLabel).toHaveClass('Mui-disabled');

    expect(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy veteran address to alternate contact' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    ).toBeDisabled();
  });

  test('disables all checkboxes including Mail Call, FM #, and copy buttons when Flown', () => {
    const flownVeteran = {
      ...baseVeteran,
      flight: { ...baseVeteran.flight, status: 'Flown' },
    };

    render(<VeteranEditForm veteran={flownVeteran} />);

    expect(screen.getByRole('checkbox', { name: /cane/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /liability waiver received/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /mail call received/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /mail call adoption/i })).toBeDisabled();
    expect(document.querySelector('input[name="call.fm_number"]')).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy veteran address to alternate contact' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    ).toBeDisabled();
  });

  test('disables editing and hides copy buttons when the user lacks records:write', () => {
    mockCan.mockImplementation((permission) => permission !== 'records:write');
    render(<VeteranEditForm veteran={baseVeteran} />);

    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /cane/i })).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Copy veteran address to emergency contact' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Copy veteran address to alternate contact' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    ).not.toBeInTheDocument();
  });

  test('normalizes blank apparel sizes to None on load without marking the form dirty', async () => {
    const onNavigationReady = jest.fn();
    const veteranWithBlankApparel = {
      ...baseVeteran,
      apparel: {
        ...baseVeteran.apparel,
        jacket_size: '',
        shirt_size: '',
      },
    };

    render(
      <VeteranEditForm veteran={veteranWithBlankApparel} onNavigationReady={onNavigationReady} />
    );

    await waitFor(() => {
      expect(onNavigationReady).toHaveBeenCalledWith({ isDirty: false });
    });

    const jacketSelect = document.querySelector('[name="apparel.jacket_size"]');
    const shirtSelect = document.querySelector('[name="apparel.shirt_size"]');
    expect(jacketSelect).toHaveValue('None');
    expect(shirtSelect).toHaveValue('None');
  });

  test('displays roster None apparel sizes on load', () => {
    const veteranFromRoster = {
      ...baseVeteran,
      apparel: {
        ...baseVeteran.apparel,
        jacket_size: 'None',
        shirt_size: 'None',
      },
    };

    render(<VeteranEditForm veteran={veteranFromRoster} />);

    expect(document.querySelector('[name="apparel.jacket_size"]')).toHaveValue('None');
    expect(document.querySelector('[name="apparel.shirt_size"]')).toHaveValue('None');
  });
});

describe('VeteranEditForm - Contact Address Copy (#351)', () => {
  
  const mockHandleGoBack = jest.fn();

  const createCopyTestVeteran = (overrides = {}) => ({
    _id: 'vet-copy-351',
    _rev: '1-copy351rev',
    type: 'Veteran',
    name: { first: 'Riley', middle: 'Q', last: 'Sample', nickname: '' },
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'WI',
      zip: '53703',
      county: 'Example County',
      phone_day: '555-555-0100',
      phone_mbl: '555-555-0101',
      phone_eve: '555-555-0102',
      email: 'riley.sample@example.com',
      ...overrides.address,
    },
    service: { branch: 'Army', rank: 'E5', dates: '1965-1970', activity: 'Infantry' },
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
      release: false,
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
      mediaWaiver: false,
      vaccinated: false,
      infection_test: false,
      nofly: false,
      history: [],
      ...overrides.flight,
    },
    emerg_contact: {
      name: 'Pat Sample',
      relation: 'Spouse',
      address: {
        street: '',
        city: '',
        state: '',
        zip: '',
        phone: '',
        phone_mbl: '',
        email: '',
        ...overrides.emerg_contact?.address,
      },
      ...overrides.emerg_contact,
    },
    alt_contact: {
      name: 'Alex Sample',
      relation: 'Sibling',
      address: {
        street: '',
        city: '',
        state: '',
        zip: '',
        phone: '',
        phone_mbl: '',
        email: '',
        ...overrides.alt_contact?.address,
      },
      ...overrides.alt_contact,
    },
    guardian: { name: '', id: '', pref_notes: '', history: [] },
    mail_call: {
      name: '',
      relation: '',
      notes: '',
      received: false,
      adopt: false,
      address: { phone: '', email: '' },
    },
    call: {
      assigned_to: '',
      notes: '',
      fm_number: '',
      how_heard_about: 'Unknown',
      mail_sent: false,
      email_sent: false,
      history: [],
    },
    shirt: { size: '' },
    apparel: {
      jacket_size: 'None',
      delivery: 'None',
      item: '',
      shirt_size: 'None',
      date: '',
      by: '',
      notes: '',
    },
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
    metadata: {
      created_at: '2024-01-01T00:00:00Z',
      created_by: 'System',
      updated_at: '2024-01-01T00:00:00Z',
      updated_by: 'System',
    },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    sessionStorage.clear();
    useRouter.mockReturnValue({ push: jest.fn(), back: jest.fn() });
    useNavigationBack.mockReturnValue(mockHandleGoBack);
    api.updateVeteran = jest.fn().mockResolvedValue(createCopyTestVeteran({ _rev: '2-saved' }));
    api.getVeteran = jest.fn();
    api.searchVeterans = jest.fn();
  });

  test('copies unsaved veteran address edits to Emergency Contact, marks form dirty, and makes no API call', async () => {
    const user = userEvent.setup();
    const onNavigationReady = jest.fn();
    const veteran = createCopyTestVeteran();

    render(<VeteranEditForm veteran={veteran} onNavigationReady={onNavigationReady} />);

    const vetStreet = document.querySelector('input[name="address.street"]');
    fireEvent.change(vetStreet, { target: { value: '456 Elm St' } });

    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    );

    expect(api.updateVeteran).not.toHaveBeenCalled();
    expect(document.querySelector('input[name="emerg_contact.address.street"]')).toHaveValue('456 Elm St');
    expect(document.querySelector('input[name="emerg_contact.address.city"]')).toHaveValue('Anytown');
    expect(document.querySelector('input[name="emerg_contact.address.phone"]')).toHaveValue('555-555-0100');

    await waitFor(() => {
      expect(onNavigationReady).toHaveBeenLastCalledWith({ isDirty: true });
    });
  });

  test('leaves form clean and makes no API call when target already equals mapped source fields', async () => {
    const user = userEvent.setup();
    const onNavigationReady = jest.fn();
    const veteran = createCopyTestVeteran({
      emerg_contact: {
        name: 'Pat Sample',
        relation: 'Spouse',
        address: {
          street: '123 Main St',
          city: 'Anytown',
          state: 'WI',
          zip: '53703',
          phone: '555-555-0100',
          phone_mbl: '555-555-0101',
          email: '',
        },
      },
    });

    render(<VeteranEditForm veteran={veteran} onNavigationReady={onNavigationReady} />);

    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.updateVeteran).not.toHaveBeenCalled();
    expect(onNavigationReady).toHaveBeenLastCalledWith({ isDirty: false });
  });

  test('saves copied values and preserves unrelated fields on Save Changes', async () => {
    const user = userEvent.setup();
    const veteran = createCopyTestVeteran({
      emerg_contact: {
        name: 'Pat Sample',
        relation: 'Spouse',
        address: {
          street: '',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: 'pat.sample@example.com',
        },
      },
      alt_contact: {
        name: 'Alex Sample',
        relation: 'Sibling',
        address: {
          street: '999 Old Ave',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: '',
        },
      },
    });

    render(<VeteranEditForm veteran={veteran} />);

    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    );
    await user.click(
      screen.getByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    );

    const dialog = screen.getByRole('dialog', { name: 'Replace existing contact address?' });
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(api.updateVeteran).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalledTimes(1);
    });

    const payload = api.updateVeteran.mock.calls[0][1];
    expect(payload.emerg_contact).toEqual({
      name: 'Pat Sample',
      relation: 'Spouse',
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        phone: '555-555-0100',
        phone_mbl: '555-555-0101',
        email: 'pat.sample@example.com',
      },
    });
    expect(payload.alt_contact).toEqual({
      name: 'Alex Sample',
      relation: 'Sibling',
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        phone: '555-555-0100',
        phone_mbl: '555-555-0101',
        email: 'pat.sample@example.com',
      },
    });
    expect(payload.name).toEqual(veteran.name);
    expect(payload.service).toEqual(veteran.service);
    expect(payload.address).toEqual(veteran.address);
  });
});
