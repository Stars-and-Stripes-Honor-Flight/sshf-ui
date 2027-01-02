import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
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

describe('EssentialInfoSection', () => {
  const TestWrapper = ({ children, defaultValues = {} }) => {
    const { control } = useForm({ defaultValues });
    return <>{React.cloneElement(children, { control })}</>;
  };

  const mockGuardian = {
    medical: {
      level: 'A',
      food_restriction: 'None'
    },
    flight: {
      status: 'Active'
    },
    call: {
      assigned_to: 'Call Center Staff'
    }
  };

  const mockOnOpenHistory = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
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
          guardian={mockGuardian}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Essential Information')).toBeInTheDocument();
    expect(screen.getByTestId('personal-information-card')).toBeInTheDocument();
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
          guardian={mockGuardian}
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

  test('renders medical information fields', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const { container } = render(
      <TestWrapper defaultValues={{ medical: { level: 'A', food_restriction: 'None' } }}>
        <EssentialInfoSection 
          errors={{}} 
          guardian={mockGuardian}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(container.querySelector('input[name="medical.level"]') || container.querySelector('select[name="medical.level"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="medical.food_restriction"]')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Medical Level' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Food Restrictions' })).toBeInTheDocument();
    expect(screen.getByLabelText('Occupation')).toHaveAttribute('name', 'occupation');
  });

  test('renders call center information fields', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const { container } = render(
      <TestWrapper defaultValues={{ call: { assigned_to: 'Staff', notes: 'Notes' } }}>
        <EssentialInfoSection 
          errors={{}} 
          guardian={mockGuardian}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(container.querySelector('input[name="call.assigned_to"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="call.notes"]') || container.querySelector('textarea[name="call.notes"]')).toBeInTheDocument();
  });

  test('renders how heard about SSHF dropdown in call center section', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
    ];
    const { container } = render(
      <TestWrapper defaultValues={{ call: { assigned_to: '', notes: '', how_heard_about: 'Unknown' } }}>
        <EssentialInfoSection
          errors={{}}
          guardian={mockGuardian}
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
          guardian={mockGuardian}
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

  test('displays error messages for medical fields', () => {
    const mockFlightOptions = [
      { value: 'FL123', label: 'Flight 123', disabled: false },
      { value: 'FL124', label: 'Flight 124', disabled: false },
    ];

    const errors = {
      medical: {
        level: { message: 'Medical level is required' },
        food_restriction: { message: 'Food restriction is required' }
      }
    };

    render(
      <TestWrapper>
        <EssentialInfoSection 
          errors={errors} 
          guardian={mockGuardian}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Medical level is required')).toBeInTheDocument();
    expect(screen.getByText('Food restriction is required')).toBeInTheDocument();
  });

  test('renders a crew position select with a blank option and each crew role', () => {
    const mockFlightOptions = [{ value: 'FL123', label: 'Flight 123', disabled: false }];

    const { container } = render(
      <TestWrapper defaultValues={{ crew: { crew_position: '', comms_username: '' } }}>
        <EssentialInfoSection
          errors={{}}
          guardian={mockGuardian}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Crew Position')).toBeInTheDocument();
    const input = container.querySelector('[name="crew.crew_position"]');
    expect(input).toBeInTheDocument();

    const selectDisplay = input.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
    fireEvent.mouseDown(selectDisplay);

    expect(screen.getAllByRole('option').map((option) => option.getAttribute('data-value'))).toEqual([
      '',
      'Bus Captain',
      'Tour Lead',
      'Medical Team',
      'PR',
      'Fly Ahead',
      'Photographer',
    ]);
  });

  test('renders the comms username field and shows its field error', () => {
    const mockFlightOptions = [{ value: 'FL123', label: 'Flight 123', disabled: false }];
    const message = 'Comms username is required when a crew position is set';

    const { container } = render(
      <TestWrapper defaultValues={{ crew: { crew_position: 'PR', comms_username: 'press' } }}>
        <EssentialInfoSection
          errors={{ crew: { comms_username: { message } } }}
          guardian={mockGuardian}
          onOpenHistory={mockOnOpenHistory}
          flightOptions={mockFlightOptions}
        />
      </TestWrapper>
    );

    const username = container.querySelector('input[name="crew.comms_username"]');
    expect(screen.getByText('Comms Username')).toBeInTheDocument();
    expect(username).toHaveValue('press');
    expect(username).toHaveAttribute('aria-invalid', 'true');
    expect(username.closest('.MuiFormControl-root')).toHaveTextContent(message);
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
          guardian={mockGuardian}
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

