import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import '@testing-library/jest-dom';
import { PairingInformationCard } from '../pairing-information-card';

// Mock dependencies
jest.mock('next/navigation');
jest.mock('../form-section-header', () => ({
  FormSectionHeader: ({ title, icon: Icon }) => (
    <div data-testid="form-section-header">
      {title}
      {Icon && <Icon data-testid="header-icon" />}
    </div>
  )
}));

describe('PairingInformationCard', () => {
  const mockPush = jest.fn();
  const mockRouter = {
    push: mockPush
  };

  const TestWrapper = ({ children, defaultValues = {} }) => {
    const { control } = useForm({ defaultValues });
    return <>{React.cloneElement(children, { control })}</>;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useRouter.mockReturnValue(mockRouter);
  });


  test('renders pairing information card with manage button', () => {
    const mockOnManagePairing = jest.fn();

    render(
      <TestWrapper>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Veteran Pairing Information"
          pairingType="veteran"
          preferenceNotesFieldName="veteran.pref_notes"
          preferenceNotesPlaceholder="Veteran preference notes"
          onManagePairing={mockOnManagePairing}
          entity={{}}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Veteran Pairing Information')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /manage pairing/i })).toBeInTheDocument();

    const fmLabel = screen.getAllByText('FM #').find((element) => element.tagName === 'LABEL');
    const fmGrid = fmLabel.closest('.MuiGrid2-root');
    expect(fmGrid.className).toEqual(expect.stringContaining('MuiGrid2-grid-xs-12'));
    expect(fmGrid.className).toEqual(expect.stringContaining('MuiGrid2-grid-sm-4'));
    expect(fmGrid.className).toEqual(expect.stringContaining('MuiGrid2-grid-md-3'));
  });

  test('calls onManagePairing when manage button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnManagePairing = jest.fn();

    render(
      <TestWrapper>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Veteran Pairing Information"
          pairingType="veteran"
          preferenceNotesFieldName="veteran.pref_notes"
          preferenceNotesPlaceholder="Veteran preference notes"
          onManagePairing={mockOnManagePairing}
          entity={{}}
        />
      </TestWrapper>
    );

    const manageButton = screen.getByRole('button', { name: /manage pairing/i });
    await user.click(manageButton);

    expect(mockOnManagePairing).toHaveBeenCalledTimes(1);
  });

  test('displays guardian pairing when entity has guardian', () => {
    const entity = {
      guardian: {
        id: 'guardian-123',
        name: 'John Guardian'
      }
    };

    render(
      <TestWrapper>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={entity}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Currently Paired Guardian')).toBeInTheDocument();
    expect(screen.getByText('John Guardian')).toBeInTheDocument();
  });

  test('styles the currently paired heading as subtitle2', () => {
    render(
      <TestWrapper>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{
            guardian: {
              id: 'guardian-123',
              name: 'John Guardian',
            },
          }}
        />
      </TestWrapper>
    );

    const heading = screen.getByText('Currently Paired Guardian');
    expect(heading).toHaveClass('MuiTypography-subtitle2');
  });

  test('displays veteran pairings when entity has veteran pairings', () => {
    const entity = {
      veteran: {
        pairings: [
          { id: 'vet-1', name: 'Veteran One' },
          { id: 'vet-2', name: 'Veteran Two' }
        ]
      }
    };

    render(
      <TestWrapper>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Veteran Pairing Information"
          pairingType="veteran"
          preferenceNotesFieldName="veteran.pref_notes"
          preferenceNotesPlaceholder="Veteran preference notes"
          onManagePairing={jest.fn()}
          entity={entity}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Currently Paired Veterans')).toBeInTheDocument();
    expect(screen.getByText('Veteran One')).toBeInTheDocument();
    expect(screen.getByText('Veteran Two')).toBeInTheDocument();
  });

  test('displays preference notes field', () => {
    render(
      <TestWrapper defaultValues={{ guardian: { pref_notes: 'Test notes' } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Guardian preference notes')).toBeInTheDocument();
    expect(screen.getByLabelText('Guardian preference notes')).toHaveValue('Test notes');
  });

  test('keeps Search for Guardian on the same row as the preference notes label', () => {
    render(
      <TestWrapper defaultValues={{ guardian: { pref_notes: 'Needs a helper' } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
          searchButton={<button type="button">Search for Guardian</button>}
        />
      </TestWrapper>
    );

    const label = screen.getByText('Guardian preference notes').closest('label');
    const action = screen.getByRole('button', { name: 'Search for Guardian' });
    const notes = screen.getByLabelText('Guardian preference notes');

    expect(label.parentElement).toContainElement(action);
    expect(notes.closest('.MuiFormControl-root').previousElementSibling).toBeNull();
  });

  test('displays error message for preference notes field', () => {
    const errors = {
      guardian: {
        pref_notes: { message: 'Preference notes error' }
      }
    };

    render(
      <TestWrapper>
        <PairingInformationCard
          errors={errors}
          cardId="test-pairing-card"
          title="Guardian Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Preference notes error')).toBeInTheDocument();
  });

  test('renders hidden fields when showHiddenFields is true and entity has guardian', () => {
    const entity = {
      guardian: {
        id: 'guardian-123',
        name: 'John Guardian'
      }
    };
    const { container } = render(
      <TestWrapper defaultValues={{ guardian: { id: 'guardian-123', name: 'John Guardian' } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          showHiddenFields={true}
          entity={entity}
        />
      </TestWrapper>
    );

    const hiddenIdField = container.querySelector('input[name="guardian.id"][type="hidden"]');
    const hiddenNameField = container.querySelector('input[name="guardian.name"][type="hidden"]');
    
    expect(hiddenIdField).toBeInTheDocument();
    expect(hiddenNameField).toBeInTheDocument();
  });

  test('renders FM # field bound to call.fm_number', () => {
    render(
      <TestWrapper defaultValues={{ call: { fm_number: '16' } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Pairing Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
        />
      </TestWrapper>
    );

    const fmInput = document.querySelector('input[name="call.fm_number"]');
    expect(fmInput).toBeInTheDocument();
    expect(fmInput).toHaveValue('16');
    expect(screen.getByLabelText('FM #')).toBe(fmInput);
  });

  test('allows editing FM # up to maxLength 5', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper defaultValues={{ call: { fm_number: '' } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Veteran Pairing Information"
          pairingType="veteran"
          preferenceNotesFieldName="veteran.pref_notes"
          preferenceNotesPlaceholder="Veteran preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
        />
      </TestWrapper>
    );

    const fmInput = document.querySelector('input[name="call.fm_number"]');
    await user.type(fmInput, '12345');
    expect(fmInput).toHaveValue('12345');
    expect(fmInput).toHaveAttribute('maxlength', '5');
  });

  test('disables FM # field when disabled is true', () => {
    render(
      <TestWrapper defaultValues={{ call: { fm_number: '16' } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Pairing Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
          disabled
        />
      </TestWrapper>
    );

    expect(document.querySelector('input[name="call.fm_number"]')).toBeDisabled();
  });

  test('treats a null FM # as an empty controlled value', () => {
    const errors = [];
    const spy = jest.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.map(String).join(' '));
    });

    render(
      <TestWrapper defaultValues={{ call: { fm_number: null } }}>
        <PairingInformationCard
          errors={{}}
          cardId="test-pairing-card"
          title="Guardian Pairing Information"
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian preference notes"
          onManagePairing={jest.fn()}
          entity={{}}
        />
      </TestWrapper>
    );

    expect(screen.getByLabelText('FM #')).toHaveValue('');
    expect(errors.join('\n')).not.toMatch(/value` prop on `%s` should not be null/);
    spy.mockRestore();
  });
});

