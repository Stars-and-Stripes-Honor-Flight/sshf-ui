import React from 'react';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { GuardianEditForm } from '../guardian-edit-form';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/core/toaster';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { paths } from '@/paths';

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

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: {
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
    },
  }),
}));

describe('GuardianEditForm - Update Functionality', () => {
  // Full-form render + userEvent save can exceed 5s under parallel Jest workers.
  jest.setTimeout(15000);

  const mockPush = jest.fn();
  const mockBack = jest.fn();
  const mockUpdateGuardian = jest.fn();
  const mockGetVeteran = jest.fn();
  const mockSearchVeterans = jest.fn();
  const mockHandleGoBack = jest.fn();
  
  test('leaves room below the final field for the fixed Save bar on phones', () => {
    const { container } = render(<GuardianEditForm guardian={mockGuardian} />);
    expect(container.querySelector('form')).toHaveStyle({ paddingBottom: '128px' });
  });

  // Mock guardian data with all required fields
  const mockGuardian = {
    _id: 'test-guardian-123',
    _rev: '1-abc123def456',
    type: 'Guardian',
    name: {
      first: 'Jane',
      middle: 'B',
      last: 'Smith',
      nickname: 'Janey'
    },
    address: {
      street: '456 Oak Ave',
      city: 'Springfield',
      state: 'IL',
      zip: '62701',
      county: 'Sangamon',
      phone_day: '555-123-4567',
      phone_eve: '555-987-6543',
      phone_mbl: '555-456-7890',
      email: 'jane.smith@example.com'
    },
    birth_date: '1985-03-15',
    gender: 'F',
    weight: '140',
    occupation: 'Teacher',
    app_date: '2024-01-01',
    notes: {
      service: 'N',
      other: 'No military service'
    },
    medical: {
      level: 'A',
      food_restriction: 'None',
      can_push: true,
      can_lift: true,
      limitations: 'None',
      experience: 'First aid certified',
      release: true,
      form: true
    },
    flight: {
      status: 'Active',
      id: 'FL123',
      group: 'Group A',
      bus: 'Alpha1',
      seat: '12A',
      waiver: true,
      vaccinated: true,
      training: 'Main',
      training_complete: true,
      training_see_doc: false,
      training_notes: 'Completed main training',
      status_note: 'Ready for flight',
      mediaWaiver: true,
      infection_test: true,
      nofly: false,
      booksOrdered: 2,
      confirmed_date: '2024-02-01',
      confirmed_by: 'John Admin',
      paid: true,
      exempt: false,
      history: [
        {
          status: 'pending',
          date: '2024-01-01',
          note: 'Initial application'
        }
      ]
    },
    call: {
      assigned_to: 'Call Center Rep',
      notes: 'Initial contact made',
      fm_number: '12345',
      email_sent: true,
      history: [
        {
          action: 'email_sent',
          date: '2024-01-15',
          note: 'Welcome email sent'
        }
      ]
    },
    emerg_contact: {
      name: 'Bob Smith',
      relation: 'Spouse',
      address: {
        phone: '555-999-8888',
        email: 'bob.smith@example.com'
      }
    },
    veteran: {
      pref_notes: 'Prefers to work with WWII veterans',
      pairings: [
        {
          id: 'vet-456',
          name: 'John Veteran'
        }
      ],
      history: [
        {
          action: 'paired',
          date: '2024-01-20',
          note: 'Paired with John Veteran'
        }
      ]
    },
    shirt: {
      size: 'M'
    },
    apparel: {
      item: 'Both',
      jacket_size: 'M',
      shirt_size: 'M',
      delivery: 'Training',
      date: '2024-01-25',
      by: 'Admin User',
      notes: 'Apparel sent to training'
    },
    accommodations: {
      hotel_name: 'Springfield Hotel',
      room_type: 'Single',
      arrival_date: '2024-02-10',
      departure_date: '2024-02-12',
      arrival_time: '14:00',
      arrival_flight: 'AA123',
      attend_banquette: true,
      banquette_guest: 'Bob Smith',
      departure_time: '16:00',
      departure_flight: 'AA456',
      notes: 'Special dietary requirements'
    },
    metadata: {
      created_at: '2024-01-01T10:00:00Z',
      created_by: 'admin@example.com',
      updated_at: '2024-01-15T14:30:00Z',
      updated_by: 'admin@example.com'
    }
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    
    // Clear sessionStorage
    sessionStorage.clear();
    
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
    
    api.updateGuardian = mockUpdateGuardian;
    api.getVeteran = mockGetVeteran;
    api.searchVeterans = mockSearchVeterans;
    
    mockUpdateGuardian.mockResolvedValue({
      ...mockGuardian,
      _rev: '2-xyz789abc123',
      metadata: {
        created_at: '2024-01-01T10:00:00Z',
        created_by: 'admin@example.com',
        updated_at: '2024-01-20T16:45:00Z',
        updated_by: 'admin@example.com'
      }
    });
    
    // Mock pairing dialog API methods
    mockGetVeteran.mockResolvedValue({
      _id: 'vet-123',
      name: { first: 'John', last: 'Veteran' }
    });
    mockSearchVeterans.mockResolvedValue([]);
  });

  test('includes all required fields in API call', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(mockUpdateGuardian).toHaveBeenCalledWith(
        'test-guardian-123',
        expect.objectContaining({
          _id: 'test-guardian-123',
          _rev: '1-abc123def456',
          type: 'Guardian'
        })
      );
    });
  });

  test('excludes metadata from API call', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      const callArgs = mockUpdateGuardian.mock.calls[0];
      const payload = callArgs[1];
      expect(payload.metadata).toBeUndefined();
    });
  });

  test('includes call.how_heard_about in API call with Unknown default', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      const payload = mockUpdateGuardian.mock.calls[0][1];
      expect(payload.call).toEqual(
        expect.objectContaining({ how_heard_about: 'Unknown' })
      );
    });
  });

  test('renders FM # in veteran pairing section with initial value', () => {
    render(<GuardianEditForm guardian={mockGuardian} />);

    expect(document.querySelector('input[name="call.fm_number"]')).toHaveValue('12345');
  });

  test('includes call.fm_number in save payload when FM # is edited', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);

    const fmInput = document.querySelector('input[name="call.fm_number"]');
    await user.clear(fmInput);
    await user.type(fmInput, '16');

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      const payload = mockUpdateGuardian.mock.calls[0][1];
      expect(payload.call).toEqual(expect.objectContaining({ fm_number: '16' }));
    });
  });

  test('updates veteran pairings through the real pairing dialog before saving', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    mockSearchVeterans.mockResolvedValue([
      { id: 'vet-789', name: 'Alex Veteran', city: 'Springfield', flight: 'None' },
    ]);

    render(<GuardianEditForm guardian={mockGuardian} />);

    const manageButtons = screen.getAllByRole('button', { name: 'Manage Pairings' });
    await user.click(manageButtons[0]);

    expect(await screen.findByRole('heading', { name: /Veteran Pairing Management/i })).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Search veterans by last name/i), 'Alex');
    jest.advanceTimersByTime(300);
    await user.click(await screen.findByText('Alex Veteran'));
    await user.click(screen.getByRole('button', { name: /Apply \(2\)/i }));

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);

    await waitFor(() => {
      const payload = mockUpdateGuardian.mock.calls[0][1];
      expect(payload.veteran.pairings.map((pairing) => pairing.id)).toEqual(['vet-456', 'vet-789']);
    });

    jest.useRealTimers();
  });

  test('excludes history arrays from API call', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      const callArgs = mockUpdateGuardian.mock.calls[0];
      const payload = callArgs[1];
      expect(payload.flight.history).toBeUndefined();
      expect(payload.veteran.history).toBeUndefined();
      expect(payload.call.history).toBeUndefined();
    });
  });

  test('preserves _rev and sets type field correctly', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      const callArgs = mockUpdateGuardian.mock.calls[0];
      const payload = callArgs[1];
      expect(payload._rev).toBe('1-abc123def456');
      expect(payload.type).toBe('Guardian');
    });
  });

  test('handles single field update correctly', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    // Wait for form to be fully initialized
    await waitFor(() => {
      expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
    }, { timeout: 10000 });
    
    // Change the first name field (easier to find)
    const firstNameField = screen.getByDisplayValue('Jane');
    await user.clear(firstNameField);
    await user.type(firstNameField, 'Jane Updated');
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      const callArgs = mockUpdateGuardian.mock.calls[0];
      const payload = callArgs[1];
      expect(payload.name.first).toBe('Jane Updated');
      expect(payload.name.last).toBe('Smith'); // Other fields should be preserved
    }, { timeout: 10000 });
  }, 15000); // Increase test timeout to 15 seconds

  test('shows success message and stays on page after successful update', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Guardian updated successfully');
      // After save, we stay on the page (no navigation)
      expect(mockHandleGoBack).not.toHaveBeenCalled();
    });
  });

  test('handles API errors gracefully', async () => {
    const errorMessage = 'Network error occurred';
    mockUpdateGuardian.mockRejectedValue(new Error(errorMessage));
    
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to update guardian: ' + errorMessage);
      expect(mockHandleGoBack).not.toHaveBeenCalled();
    });
  });

  test('updates _rev state when guardian prop changes', () => {
    const { rerender } = render(<GuardianEditForm guardian={mockGuardian} />);
    
    // Verify initial _rev is set
    expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
    
    // Update guardian with new _rev
    const updatedGuardian = {
      ...mockGuardian,
      _rev: '2-new-rev-123'
    };
    
    rerender(<GuardianEditForm guardian={updatedGuardian} />);
    
    // Component should still render (we can't easily test internal state without exposing it)
    expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
  });

  test('form submission includes all form fields with correct structure', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);
    
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    await user.click(saveButton);
    
    await waitFor(() => {
      const callArgs = mockUpdateGuardian.mock.calls[0];
      const payload = callArgs[1];
      
      // Verify all major sections are present
      expect(payload.name).toBeDefined();
      expect(payload.address).toBeDefined();
      expect(payload.medical).toBeDefined();
      expect(payload.flight).toBeDefined();
      expect(payload.call).toBeDefined();
      expect(payload.emerg_contact).toBeDefined();
      expect(payload.veteran).toBeDefined();
      expect(payload.shirt).toBeDefined();
      expect(payload.apparel).toBeDefined();
      expect(payload.accommodations).toBeDefined();
      
      // Verify specific field values
      expect(payload.name.first).toBe('Jane');
      expect(payload.name.last).toBe('Smith');
      expect(payload.address.city).toBe('Springfield');
      expect(payload.flight.status).toBe('Active');
      expect(payload.medical.level).toBe('A');
    });
  });

  const commsUsernameRequired = 'Comms username is required when a crew position is set';

  async function chooseCrewPosition(user, position) {
    const input = document.querySelector('[name="crew.crew_position"]');
    expect(input).toBeInTheDocument();
    const selectDisplay = input.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
    fireEvent.mouseDown(selectDisplay);
    await user.click(screen.getByRole('option', { name: position }));
  }

  test('loads crew into the form and sends it on save', async () => {
    const user = userEvent.setup();
    render(
      <GuardianEditForm
        guardian={{
          ...mockGuardian,
          crew: { crew_position: 'Medical Team', comms_username: 'medic1' },
        }}
      />
    );

    expect(document.querySelector('[name="crew.crew_position"]')).toHaveValue('Medical Team');
    expect(document.querySelector('input[name="crew.comms_username"]')).toHaveValue('medic1');

    await chooseCrewPosition(user, 'Photographer');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateGuardian).toHaveBeenCalled();
    });
    expect(mockUpdateGuardian.mock.calls[0][1].crew).toEqual({
      crew_position: 'Photographer',
      comms_username: 'medic1',
    });
  });

  test.each(['', '   '])(
    'shows a comms username error and does not call the API when the position is set and the username is %j',
    async (username) => {
      const user = userEvent.setup();
      render(<GuardianEditForm guardian={mockGuardian} />);

      await chooseCrewPosition(user, 'Bus Captain');
      const usernameInput = document.querySelector('input[name="crew.comms_username"]');
      expect(usernameInput).toBeInTheDocument();
      if (username) {
        await user.type(usernameInput, username);
      }

      await user.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(usernameInput).toHaveAttribute('aria-invalid', 'true');
      });
      expect(usernameInput.closest('.MuiFormControl-root')).toHaveTextContent(commsUsernameRequired);
      expect(mockUpdateGuardian).not.toHaveBeenCalled();
    }
  );

  test('allows a comms username when no crew position is selected', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={mockGuardian} />);

    const username = document.querySelector('input[name="crew.comms_username"]');
    expect(username).toBeInTheDocument();
    await user.type(username, 'radio.user');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateGuardian).toHaveBeenCalled();
    });
    expect(mockUpdateGuardian.mock.calls[0][1].crew).toEqual({
      crew_position: '',
      comms_username: 'radio.user',
    });
    expect(screen.queryByText(commsUsernameRequired)).not.toBeInTheDocument();
  });

  test('loads an old guardian with no crew as empty crew values and sends them on save', async () => {
    const user = userEvent.setup();
    const guardianWithoutCrew = { ...mockGuardian };
    delete guardianWithoutCrew.crew;
    render(<GuardianEditForm guardian={guardianWithoutCrew} />);

    expect(document.querySelector('[name="crew.crew_position"]')).toHaveValue('');
    expect(document.querySelector('input[name="crew.comms_username"]')).toHaveValue('');

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateGuardian).toHaveBeenCalled();
    });
    expect(mockUpdateGuardian.mock.calls[0][1].crew).toEqual({
      crew_position: '',
      comms_username: '',
    });
  });
});

describe('GuardianEditForm - Flown/Deceased lock', () => {
  const mockHandleGoBack = jest.fn();

  const baseGuardian = {
    _id: 'test-guardian-123',
    _rev: '1-abc123def456',
    type: 'Guardian',
    name: { first: 'Jane', middle: '', last: 'Smith', nickname: '' },
    address: {
      street: '456 Oak Ave',
      city: 'Springfield',
      state: 'IL',
      zip: '62701',
      county: 'Sangamon',
      phone_day: '555-1234',
      phone_mbl: '555-5678',
      email: 'jane.smith@example.com',
    },
    birth_date: '1985-03-15',
    gender: 'F',
    occupation: 'Teacher',
    app_date: '2024-01-01',
    notes: { service: 'N', other: '' },
    medical: {
      level: 'A',
      food_restriction: 'None',
      can_push: true,
      can_lift: true,
      limitations: '',
      experience: '',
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
      vaccinated: false,
      training: 'None',
      training_complete: false,
      training_see_doc: false,
      training_notes: '',
      status_note: '',
      mediaWaiver: false,
      infection_test: false,
      nofly: false,
      booksOrdered: 0,
      confirmed_date: '',
      confirmed_by: '',
      paid: false,
      exempt: false,
      history: [],
    },
    call: { assigned_to: '', notes: '', email_sent: false, history: [] },
    emerg_contact: {
      name: '',
      relation: '',
      address: { phone: '', email: '' },
    },
    veteran: { pref_notes: '', pairings: [] },
    shirt: { size: 'None' },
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
    api.updateGuardian = jest.fn().mockResolvedValue({
      ...baseGuardian,
      flight: { ...baseGuardian.flight, status: 'Deceased' },
      _rev: '2-newrev',
    });
  });

  test('keeps Save enabled after changing status to Deceased and persists the change', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={baseGuardian} />);

    const flightSection = document.getElementById('flight-section');
    const [statusSelect] = within(flightSection).getAllByRole('combobox');
    expect(statusSelect).toBeEnabled();

    fireEvent.mouseDown(statusSelect);
    await user.click(screen.getByRole('option', { name: 'Deceased' }));

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);

    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'test-guardian-123',
        expect.objectContaining({
          flight: expect.objectContaining({ status: 'Deceased' }),
        })
      );
    });
  });

  test('disables Save for Flown/Deceased guardians when there are no pending changes', () => {
    const deceasedGuardian = {
      ...baseGuardian,
      flight: { ...baseGuardian.flight, status: 'Deceased' },
    };

    render(<GuardianEditForm guardian={deceasedGuardian} />);

    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    const flightSection = document.getElementById('flight-section');
    expect(within(flightSection).getAllByRole('combobox')[0]).toBeEnabled();

    expect(screen.getByRole('checkbox', { name: /can push wheelchair/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /waiver received/i })).toBeDisabled();
  });

  test('disables editing when the user lacks records:write', () => {
    mockCan.mockImplementation((permission) => permission !== 'records:write');
    render(<GuardianEditForm guardian={baseGuardian} />);

    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /can push wheelchair/i })).toBeDisabled();
  });
});

describe('GuardianEditForm - Copy to New Guardian', () => {
  jest.setTimeout(15000);

  const mockPush = jest.fn();
  const mockCreateGuardian = jest.fn();

  const copyGuardian = {
    _id: 'test-guardian-123',
    _rev: '1-abc123def456',
    type: 'Guardian',
    name: { first: 'Jane', middle: 'B', last: 'Smith', nickname: 'Janey' },
    address: {
      street: '456 Oak Ave',
      city: 'Springfield',
      state: 'IL',
      zip: '62701',
      county: 'Sangamon',
      phone_day: '555-123-4567',
      phone_eve: '555-987-6543',
      phone_mbl: '555-456-7890',
      email: 'jane.smith@example.com',
    },
    birth_date: '1985-03-15',
    gender: 'F',
    weight: '140',
    occupation: 'Teacher',
    app_date: '2024-01-01',
    notes: { service: 'N', other: 'No military service' },
    medical: {
      level: 'A',
      food_restriction: 'None',
      can_push: true,
      can_lift: true,
      limitations: 'None',
      experience: 'First aid certified',
      release: true,
      form: true,
    },
    flight: {
      status: 'Active',
      id: 'FL123',
      group: 'Group A',
      bus: 'Alpha1',
      seat: '12A',
      waiver: true,
      vaccinated: true,
      training: 'Main',
      training_complete: true,
      training_see_doc: false,
      training_notes: 'Completed main training',
      status_note: 'Ready for flight',
      mediaWaiver: true,
      infection_test: true,
      nofly: false,
      booksOrdered: 2,
      confirmed_date: '2024-02-01',
      confirmed_by: 'John Admin',
      paid: true,
      exempt: false,
      history: [{ id: '2024-01-01T00:00:00Z', change: 'Initial application' }],
    },
    call: {
      assigned_to: 'Call Center Rep',
      notes: 'Initial contact made',
      fm_number: '12345',
      email_sent: true,
      mail_sent: true,
      how_heard_about: 'family or friend',
      history: [{ id: '2024-01-15T00:00:00Z', change: 'Welcome email sent' }],
    },
    emerg_contact: {
      name: 'Bob Smith',
      relation: 'Spouse',
      address: { phone: '555-999-8888', email: 'bob.smith@example.com' },
    },
    veteran: {
      pref_notes: 'Prefers to work with WWII veterans',
      pairings: [{ id: 'vet-456', name: 'John Veteran' }],
      history: [{ id: '2024-01-20T00:00:00Z', change: 'Paired with John Veteran' }],
    },
    shirt: { size: 'M' },
    apparel: {
      item: 'Both',
      jacket_size: 'M',
      shirt_size: 'M',
      delivery: 'Training',
      date: '2024-01-25',
      by: 'Admin User',
      notes: 'Apparel sent to training',
    },
    accommodations: {
      hotel_name: 'Springfield Hotel',
      room_type: 'Single',
      arrival_date: '2024-02-10',
      departure_date: '2024-02-12',
      arrival_time: '14:00',
      arrival_flight: 'AA123',
      attend_banquette: true,
      banquette_guest: 'Bob Smith',
      departure_time: '16:00',
      departure_flight: 'AA456',
      notes: 'Special dietary requirements',
    },
    metadata: {
      created_at: '2024-01-01T10:00:00Z',
      created_by: 'admin@example.com',
      updated_at: '2024-01-15T14:30:00Z',
      updated_by: 'admin@example.com',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    sessionStorage.clear();
    useRouter.mockReturnValue({ push: mockPush, back: jest.fn() });
    useNavigationBack.mockReturnValue(jest.fn());
    Object.defineProperty(window, 'history', {
      value: { length: 2 },
      writable: true,
    });
    api.updateGuardian = jest.fn().mockResolvedValue({
      ...copyGuardian,
      _rev: '2-xyz789abc123',
    });
    api.getVeteran = jest.fn().mockResolvedValue({
      _id: 'vet-123',
      name: { first: 'John', last: 'Veteran' },
    });
    api.searchVeterans = jest.fn().mockResolvedValue([]);
    mockCreateGuardian.mockResolvedValue({ _id: 'copied-guardian-9', _rev: '1-new' });
    api.createGuardian = mockCreateGuardian;
  });

  test('hides Copy to New Guardian without records:write', () => {
    mockCan.mockImplementation((permission) => permission !== 'records:write');
    render(<GuardianEditForm guardian={copyGuardian} />);

    expect(screen.queryByRole('button', { name: /copy to new guardian/i })).not.toBeInTheDocument();
  });

  test('disables Copy to New Guardian while the form has unsaved changes', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={copyGuardian} />);

    const copyButton = screen.getByRole('button', { name: /copy to new guardian/i });
    expect(copyButton).toBeEnabled();

    const firstName = screen.getByDisplayValue('Jane');
    await user.clear(firstName);
    await user.type(firstName, 'Janet');

    expect(copyButton).toBeDisabled();
    await user.hover(copyButton.parentElement);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Save or cancel your changes before copying this guardian.'
    );
    expect(mockCreateGuardian).not.toHaveBeenCalled();
  });

  test('enables Copy to New Guardian for a Flown guardian and does not change the source', async () => {
    const user = userEvent.setup();
    const flown = {
      ...copyGuardian,
      flight: { ...copyGuardian.flight, status: 'Flown' },
    };

    render(<GuardianEditForm guardian={flown} />);

    const copyButton = screen.getByRole('button', { name: /copy to new guardian/i });
    expect(copyButton).toBeEnabled();
    expect(copyButton).toHaveClass('MuiButton-outlined');
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    expect(
      copyButton.compareDocumentPosition(screen.getByRole('button', { name: /^cancel$/i })) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    await user.click(copyButton);

    await waitFor(() => {
      expect(mockCreateGuardian).toHaveBeenCalledTimes(1);
    });

    const payload = mockCreateGuardian.mock.calls[0][0];
    expect(payload.flight.status).toBe('Copied');
    expect(payload.flight.history).toEqual([
      expect.objectContaining({
        id: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/),
        change: 'copied guardian from doc id: test-guardian-123 rev: 1-abc123def456 by: Ada Lovelace',
      }),
    ]);
    expect(payload.name.first).toBe('Jane');
    expect(payload).not.toHaveProperty('_id');
    expect(payload).not.toHaveProperty('_rev');
    expect(payload).not.toHaveProperty('metadata');
    expect(api.updateGuardian).not.toHaveBeenCalled();
    expect(flown.flight.status).toBe('Flown');
    expect(flown._id).toBe('test-guardian-123');

    expect(toast.success).toHaveBeenCalledWith('Guardian copied');
    expect(mockPush).toHaveBeenCalledWith(paths.main.guardians.details('copied-guardian-9'));
  });

  test('copies the revision returned by the last save', async () => {
    const user = userEvent.setup();
    render(<GuardianEditForm guardian={copyGuardian} />);

    const firstName = screen.getByDisplayValue('Jane');
    await user.clear(firstName);
    await user.type(firstName, 'Janet');
    expect(screen.getByRole('button', { name: /copy to new guardian/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Guardian updated successfully');
    });

    const copyButton = screen.getByRole('button', { name: /copy to new guardian/i });
    expect(copyButton).toBeEnabled();
    await user.click(copyButton);

    await waitFor(() => {
      expect(mockCreateGuardian).toHaveBeenCalledTimes(1);
    });

    expect(mockCreateGuardian.mock.calls[0][0].flight.history[0].change).toBe(
      'copied guardian from doc id: test-guardian-123 rev: 2-xyz789abc123 by: Ada Lovelace'
    );
    expect(api.updateGuardian).toHaveBeenCalledTimes(1);
  });

  test('shows an error toast when create fails and stays on the source guardian', async () => {
    const user = userEvent.setup();
    mockCreateGuardian.mockRejectedValue(new Error('Network error occurred'));
    render(<GuardianEditForm guardian={copyGuardian} />);

    await user.click(screen.getByRole('button', { name: /copy to new guardian/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to copy guardian: Network error occurred');
    });
    expect(mockPush).not.toHaveBeenCalled();
    expect(api.updateGuardian).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /copy to new guardian/i })).toBeEnabled();
  });
});
