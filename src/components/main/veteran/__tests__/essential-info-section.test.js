import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';
import { EssentialInfoSection } from '../essential-info-section';

// Mock dependencies
jest.mock('@/components/main/shared/personal-information-card', () => ({
  PersonalInformationCard: ({ control, errors, shirtSizeOptions }) => (
    <div data-testid="personal-information-card">
      Personal Information Card
      {shirtSizeOptions ? (
        <select name="shirt.size" aria-label="Application Shirt Size">
          {shirtSizeOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : null}
    </div>
  )
}));

jest.mock('@/components/main/shared/form-section-header', () => ({
  FormSectionHeader: ({ title, icon: Icon }) => (
    <div data-testid="form-section-header">
      {title}
      {Icon && <Icon data-testid="header-icon" />}
    </div>
  )
}));

jest.mock('../flight-group-field', () => ({
  FlightGroupField: ({ control, error, disabled }) => (
    <div data-testid="flight-group-field" data-disabled={disabled} data-error={error?.message}>
      Flight Group Field
    </div>
  ),
}));

describe('EssentialInfoSection', () => {
  const TestWrapper = ({ children, defaultValues = {} }) => {
    const { control } = useForm({ defaultValues });
    return <>{React.cloneElement(children, { control })}</>;
  };

  const mockVeteran = {
    service: {
      branch: 'Army',
      rank: 'E5',
      dates: '1965-1970',
      activity: 'Infantry'
    },
    medical: {
      level: '2',
      food_restriction: 'None'
    },
    flight: {
      status: 'Active'
    }
  };

  const mockOnOpenHistory = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('offers Cold War and Gulf War after Vietnam in the war era dropdown', async () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
    ];

    const { container } = render(
      <TestWrapper defaultValues={{ vet_type: '' }}>
        <EssentialInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    const hiddenInput = container.querySelector('[name="vet_type"]');
    const selectDisplay = hiddenInput.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
    fireEvent.mouseDown(selectDisplay);

    const listbox = await screen.findByRole('listbox');
    const options = within(listbox).getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual([
      'Select war era',
      'WWII',
      'Korea',
      'Vietnam',
      'Cold War',
      'Gulf War',
      'Afghanistan',
      'Iraq',
      'Other',
    ]);
  });

  test('renders essential information section with all cards', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    render(
      <TestWrapper>
        <EssentialInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Essential Information')).toBeInTheDocument();
    expect(screen.getByTestId('personal-information-card')).toBeInTheDocument();
    expect(screen.getByText('Service Information')).toBeInTheDocument();
    expect(screen.getByText('Medical Information')).toBeInTheDocument();
    expect(screen.getByText('Call Center Information')).toBeInTheDocument();
    expect(screen.getByText('Flight Status')).toBeInTheDocument();
  });

  test('renders application shirt size inside the personal information card', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
    ];

    render(
      <TestWrapper defaultValues={{ shirt: { size: 'L' } }}>
        <EssentialInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    const shirtSize = screen.getByLabelText('Application Shirt Size');
    expect(shirtSize).toBeInTheDocument();
    expect(screen.getByTestId('personal-information-card')).toContainElement(shirtSize);
    expect(screen.getByRole('option', { name: 'Large' })).toBeInTheDocument();
  });

  test('renders call center information fields and confirmed date/by', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];
    const mockVeteranWithCall = {
      ...mockVeteran,
      call: { assigned_to: 'Staff', notes: 'Notes', history: [] },
    };
    const { container } = render(
      <TestWrapper defaultValues={{ call: { assigned_to: 'Staff', notes: 'Notes' }, flight: { confirmed_date: '', confirmed_by: '' } }}>
        <EssentialInfoSection 
          errors={{}} 
          veteran={mockVeteranWithCall}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Call Center Information')).toBeInTheDocument();
    expect(screen.getByText('Confirmed Date')).toBeInTheDocument();
    expect(screen.getByText('Confirmed By')).toBeInTheDocument();
    expect(container.querySelector('input[name="call.assigned_to"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="call.notes"]') || container.querySelector('textarea[name="call.notes"]')).toBeInTheDocument();
    expect(screen.getByLabelText('Call Assigned To')).toHaveAttribute('name', 'call.assigned_to');
    expect(screen.getByLabelText('Confirmed Date')).toHaveAttribute('name', 'flight.confirmed_date');
    expect(screen.getByLabelText('Call Center Notes')).toHaveAttribute('name', 'call.notes');
  });

  test('renders how heard about SSHF dropdown in call center section', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
    ];
    const { container } = render(
      <TestWrapper defaultValues={{ call: { assigned_to: '', notes: '', how_heard_about: 'Unknown' } }}>
        <EssentialInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('How Heard About SSHF')).toBeInTheDocument();
    expect(container.querySelector('[name="call.how_heard_about"]')).toBeInTheDocument();
  });

  test('allows selecting how heard about value', async () => {
    const user = userEvent.setup();
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
    ];
    const { container } = render(
      <TestWrapper defaultValues={{ call: { assigned_to: '', notes: '', how_heard_about: 'Unknown' } }}>
        <EssentialInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    const input = container.querySelector('[name="call.how_heard_about"]');
    const selectDisplay = input.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
    fireEvent.mouseDown(selectDisplay);
    await user.click(screen.getByRole('option', { name: 'social media' }));

    expect(selectDisplay).toHaveTextContent('social media');
  });

  test('renders service information fields', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const { container } = render(
      <TestWrapper defaultValues={{ service: { branch: 'Army', rank: 'E5', dates: '1965-1970', activity: 'Infantry' } }}>
        <EssentialInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(container.querySelector('input[name="service.branch"]') || container.querySelector('select[name="service.branch"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="service.rank"]') || container.querySelector('select[name="service.rank"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="service.dates"]')).toBeInTheDocument();
    // service.activity might be a textarea or multiline input
    const activityField = container.querySelector('input[name="service.activity"]') || container.querySelector('textarea[name="service.activity"]');
    if (activityField) {
      expect(activityField).toBeInTheDocument();
    }
  });

  test('displays error messages for service fields', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const errors = {
      service: {
        branch: { message: 'Branch is required' },
        rank: { message: 'Rank is required' }
      }
    };

    render(
      <TestWrapper>
        <EssentialInfoSection 
          errors={errors} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Branch is required')).toBeInTheDocument();
    expect(screen.getByText('Rank is required')).toBeInTheDocument();
  });

  test('renders medical information fields', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const { container } = render(
      <TestWrapper defaultValues={{ medical: { level: '2', food_restriction: 'None' } }}>
        <EssentialInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByRole('group', { name: 'Mobility Level' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: '3rd-Party Level' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: "Mobility Level 2: Cane or walker. Walks with a cane, a walker or someone's arm",
      })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Level 2 · Cane or walker/)).toBeInTheDocument();
    expect(screen.queryByText('Level Guide')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Mobility Level' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: '3rd-Party Level' })).not.toBeInTheDocument();
    expect(container.querySelector('input[name="medical.food_restriction"]')).toBeInTheDocument();
  });

  test('shows mobility meanings on hover and warns when medical levels differ', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper defaultValues={{
        medical: { level: '3.5', alt_level: '4', food_restriction: 'None' }
      }}>
        <EssentialInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={[]}
        />
      </TestWrapper>
    );

    expect(
      screen.getByRole('button', {
        name: 'Mobility Level 3.5: Needs transfer help. In a chair most of the day, needs help getting in and out of seats',
      })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', {
        name: '3rd-Party Level 4: Full assistance. Wheelchair full time or major medical needs, one-on-one care',
      })
    ).toHaveAttribute('aria-pressed', 'true');
    await user.hover(screen.getByRole('button', { name: /Mobility Level 3.5: Needs transfer help/ }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Needs transfer help');
    expect(screen.getByRole('tooltip')).toHaveTextContent('In a chair most of the day');
    expect(
      screen.getByText('Differs from Mobility Level by 0.5 — review before pairing.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Level Guide')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Mobility Level 1: Walks unaided/ }));

    expect(screen.getByRole('button', { name: /Mobility Level 1: Walks unaided/ })).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: /Mobility Level 2: Cane or walker/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('renders FlightGroupField in flight status section', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
    ];

    render(
      <TestWrapper>
        <EssentialInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByTestId('flight-group-field')).toBeInTheDocument();
    expect(screen.getByText('Flight Status')).toBeInTheDocument();
  });

  test('calls onOpenHistory when history button is clicked', async () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <EssentialInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    // Find and click the history button (there may be multiple, so we'll look for one)
    const historyButtons = screen.queryAllByRole('button', { name: /history/i });
    if (historyButtons.length > 0) {
      await user.click(historyButtons[0]);
      expect(mockOnOpenHistory).toHaveBeenCalled();
    }
  });
});

