import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import '@testing-library/jest-dom';
import { generatedCssFor } from '@/components/main/shared/__tests__/grid-size';
import { renderWithTheme, responsiveToken } from '@/test/theme-render';
import { veteranSchema } from '@/schemas/veteran';
import { ContactInfoSection } from '../contact-info-section';

// Mock dependencies
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  })
}));
jest.mock('@/components/main/shared/address-information-card', () => ({
  AddressInformationCard: ({ control, errors }) => (
    <div data-testid="address-information-card">
      Address Information Card
    </div>
  )
}));

jest.mock('@/components/main/shared/pairing-information-card', () => ({
  PairingInformationCard: ({ control, errors, title, onManagePairing }) => (
    <div data-testid="pairing-information-card">
      <div>{title}</div>
      <button onClick={onManagePairing}>Manage Pairing</button>
    </div>
  )
}));

jest.mock('@/components/main/shared/form-section-header', () => ({
  FormSectionHeader: ({ title, icon: Icon, actions }) => (
    <div data-testid="form-section-header">
      {title}
      {Icon && <Icon data-testid="header-icon" />}
      {actions}
    </div>
  )
}));

describe('ContactInfoSection', () => {
  const TestWrapper = ({ children, defaultValues = {} }) => {
    const { control } = useForm({ defaultValues });
    return <>{React.cloneElement(children, { control })}</>;
  };

  const mockVeteran = {
    call: {
      assigned_to: 'Call Center Staff',
      notes: 'Call notes'
    },
    emerg_contact: {
      name: 'Jane Doe',
      relation: 'Spouse'
    },
    guardian: {
      id: 'guardian-123',
      name: 'John Guardian'
    }
  };

  const mockOnOpenHistory = jest.fn();
  const mockOnManagePairing = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders contact information section with all cards', () => {
    render(
      <TestWrapper>
        <ContactInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Contact Information')).toBeInTheDocument();
    expect(screen.getByTestId('address-information-card')).toBeInTheDocument();
    expect(screen.getByText('Emergency Contact')).toBeInTheDocument();
  });

  test('renders emergency contact fields', () => {
    const { container } = render(
      <TestWrapper defaultValues={{ emerg_contact: { name: 'Jane Doe', relation: 'Spouse' } }}>
        <ContactInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
        />
      </TestWrapper>
    );

    expect(container.querySelector('input[name="emerg_contact.name"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="emerg_contact.relation"]')).toBeInTheDocument();
    expect(screen.getByLabelText('Emergency Contact Name')).toHaveAttribute('name', 'emerg_contact.name');
    expect(screen.getAllByLabelText('Day Phone').length).toBeGreaterThan(0);
  });

  test('gives the emergency-contact jump target responsive scroll margins', () => {
    const { container } = render(
      <TestWrapper>
        <ContactInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
        />
      </TestWrapper>
    );
    const css = generatedCssFor(container.querySelector('#emergency-contact-section'));
    expect(css).toMatch(/scroll-margin-top:\s*136px/);
    expect(css).toMatch(/scroll-margin-top:\s*132px/);
  });

  test('displays error messages for contact fields', () => {
    const errors = {
      emerg_contact: {
        name: { message: 'Name is required' }
      }
    };

    render(
      <TestWrapper>
        <ContactInfoSection 
          errors={errors} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Name is required')).toBeInTheDocument();
  });

  test('calls onManagePairing when manage pairing button is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <ContactInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
        />
      </TestWrapper>
    );

    const manageButton = screen.getByText('Manage Pairing');
    await user.click(manageButton);
    expect(mockOnManagePairing).toHaveBeenCalledTimes(1);
  });

  test('renders guardian information card', () => {
    render(
      <TestWrapper>
        <ContactInfoSection 
          errors={{}} 
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
        />
      </TestWrapper>
    );

    expect(screen.getByTestId('pairing-information-card')).toBeInTheDocument();
  });

  test('disables Mail Call checkboxes when section is disabled', () => {
    render(
      <TestWrapper
        defaultValues={{
          mail_call: { received: false, adopt: false, address: { phone: '', email: '' } },
        }}
      >
        <ContactInfoSection
          errors={{}}
          veteran={mockVeteran}
          onOpenHistory={mockOnOpenHistory}
          onManagePairing={mockOnManagePairing}
          disabled
        />
      </TestWrapper>
    );

    expect(screen.getByRole('checkbox', { name: /mail call received/i })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /mail call adoption/i })).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: /mail call received/i }).closest('.MuiFormControlLabel-root')
    ).toHaveClass('Mui-disabled');
  });
});

const FORMATTED = '414-555-1212';

// alt_contact and mail_call are not on veteranSchema. Filled values use the same
// ###-###-#### rule as emerg_contact.address.phone. Empty optional values use the
// '' union already used by veteranCreateSchema for optional phones.
const formattedPhone = () => veteranSchema.shape.emerg_contact.shape.address.shape.phone;

function MaskedPhoneForm({ schema, defaultValues, onSubmit, children }) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues, resolver: zodResolver(schema) });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {children({ control, errors })}
      <button type="submit">Save</button>
    </form>
  );
}

function schemaFor(path) {
  const keys = path.split('.');
  const leaf = keys.pop();
  return keys.reduceRight((inner, key) => z.object({ [key]: inner }), z.object({ [leaf]: formattedPhone() }));
}

function savedValue(saved, path) {
  return path.split('.').reduce((current, key) => current[key], saved);
}

const veteranPhoneDefaults = {
  emerg_contact: { address: { phone: '', phone_mbl: '' } },
  alt_contact: { address: { phone: '', phone_mbl: '' } },
  mail_call: { received: false, adopt: false, address: { phone: '', email: '' } },
};

describe('veteran ContactInfoSection phone mask', () => {
  const veteran = {
    guardian: { pref_notes: '' },
  };

  test.each([
    'emerg_contact.address.phone',
    'emerg_contact.address.phone_mbl',
    'alt_contact.address.phone',
    'alt_contact.address.phone_mbl',
    'mail_call.address.phone',
  ])('typing 4145551212 in %s shows and saves 414-555-1212', async (path) => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const fieldSchema = formattedPhone();

    const { container } = render(
      <MaskedPhoneForm schema={schemaFor(path)} defaultValues={veteranPhoneDefaults} onSubmit={onSubmit}>
        {({ control, errors }) => (
          <ContactInfoSection
            control={control}
            errors={errors}
            veteran={veteran}
            onOpenHistory={jest.fn()}
            onManagePairing={jest.fn()}
            watch={() => ''}
          />
        )}
      </MaskedPhoneForm>
    );

    const input = container.querySelector(`input[name="${path}"]`);
    expect(input).toBeTruthy();
    await user.type(input, '4145551212');

    expect(input).toHaveValue(FORMATTED);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    const saved = onSubmit.mock.calls[0][0];
    expect(savedValue(saved, path)).toBe(FORMATTED);
    expect(fieldSchema.safeParse(savedValue(saved, path)).success).toBe(true);
  });

  test('clearing the optional mail call phone saves an empty string', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const fieldSchema = z.union([z.literal(''), formattedPhone()]);
    const schema = z.object({
      mail_call: z.object({
        address: z.object({ phone: fieldSchema }),
      }),
    });

    const { container } = render(
      <MaskedPhoneForm
        schema={schema}
        defaultValues={{
          ...veteranPhoneDefaults,
          mail_call: { received: false, adopt: false, address: { phone: FORMATTED, email: '' } },
        }}
        onSubmit={onSubmit}
      >
        {({ control, errors }) => (
          <ContactInfoSection
            control={control}
            errors={errors}
            veteran={veteran}
            onOpenHistory={jest.fn()}
            onManagePairing={jest.fn()}
            watch={() => ''}
          />
        )}
      </MaskedPhoneForm>
    );

    const input = container.querySelector('input[name="mail_call.address.phone"]');
    await user.clear(input);
    expect(input).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    expect(onSubmit.mock.calls[0][0]).toEqual({ mail_call: { address: { phone: '' } } });
    expect(fieldSchema.safeParse('').success).toBe(true);
  });
});

function CopyFormHarness({
  defaultValues,
  canWrite = true,
  disabled = false,
  onSubmit = jest.fn(),
}) {
  const {
    control,
    errors = {},
    watch,
    getValues,
    setValue,
    setFocus,
    handleSubmit,
    formState: { isDirty },
  } = useForm({ defaultValues });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div data-testid="form-dirty">{String(isDirty)}</div>
      <div data-testid="vet-street-snapshot">{watch('address.street') || ''}</div>
      <button
        type="button"
        onClick={() => setValue('address.street', '789 Pine Rd')}
      >
        Edit Vet Street
      </button>
      <ContactInfoSection
        control={control}
        errors={errors}
        veteran={{ guardian: { pref_notes: '' } }}
        onOpenHistory={jest.fn()}
        onManagePairing={jest.fn()}
        watch={watch}
        getValues={getValues}
        setValue={setValue}
        setFocus={setFocus}
        canWrite={canWrite}
        disabled={disabled}
      />
    </form>
  );
}

const createContactDefaults = (overrides = {}) => ({
  address: {
    street: '123 Main St',
    city: 'Anytown',
    state: 'WI',
    zip: '53703',
    county: 'Example County',
    phone_day: '555-555-0100',
    phone_mbl: '555-555-0101',
    phone_eve: '555-555-0102',
    email: 'vet.sample@example.com',
    ...overrides.address,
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
    ...(overrides.emerg_contact
      ? { name: overrides.emerg_contact.name ?? 'Pat Sample', relation: overrides.emerg_contact.relation ?? 'Spouse' }
      : {}),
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
    ...(overrides.alt_contact
      ? { name: overrides.alt_contact.name ?? 'Alex Sample', relation: overrides.alt_contact.relation ?? 'Sibling' }
      : {}),
  },
  mail_call: {
    name: '',
    relation: '',
    notes: '',
    received: false,
    adopt: false,
    address: { phone: '', email: '' },
  },
  guardian: { pref_notes: '' },
});

describe('ContactInfoSection - contact address copy actions (#351)', () => {
  test('renders one copy button in Emergency Contact and two in Alternate Contact with distinct accessible names and type="button"', () => {
    const { container } = render(<CopyFormHarness defaultValues={createContactDefaults()} />);

    const emergencyCard = container.querySelector('#emergency-contact-section');
    const alternateCard = screen.getByText('Alternate Contact').closest('.MuiCard-root');

    const v1Button = within(emergencyCard).getByRole('button', {
      name: 'Copy veteran address to emergency contact',
    });
    expect(v1Button).toHaveTextContent('Copy Veteran Address');
    expect(v1Button).toHaveAttribute('type', 'button');
    expect(within(emergencyCard).getAllByRole('button', { name: /copy/i })).toHaveLength(1);

    const v2Button = within(alternateCard).getByRole('button', {
      name: 'Copy veteran address to alternate contact',
    });
    const v3Button = within(alternateCard).getByRole('button', {
      name: 'Copy emergency contact address to alternate contact',
    });
    expect(v2Button).toHaveTextContent('Copy Veteran Address');
    expect(v2Button).toHaveAttribute('type', 'button');
    expect(v3Button).toHaveTextContent('Copy Emergency Contact Address');
    expect(v3Button).toHaveAttribute('type', 'button');
    expect(within(alternateCard).getAllByRole('button', { name: /copy/i })).toHaveLength(2);
  });

  test('clicking V1 fills Emergency Contact fields, leaves veteran address unchanged, skips empty sources, and does not copy name/relation/email', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const defaults = createContactDefaults({
      address: { phone_mbl: '' },
      emerg_contact: {
        address: {
          phone_mbl: '555-555-0188',
          email: 'pat.existing@example.com',
        },
      },
    });

    const { container } = render(<CopyFormHarness defaultValues={defaults} onSubmit={onSubmit} />);

    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container.querySelector('input[name="emerg_contact.address.street"]')).toHaveValue('123 Main St');
    expect(container.querySelector('input[name="emerg_contact.address.city"]')).toHaveValue('Anytown');
    expect(container.querySelector('input[name="emerg_contact.address.state"]')).toHaveValue('WI');
    expect(container.querySelector('input[name="emerg_contact.address.zip"]')).toHaveValue('53703');
    expect(container.querySelector('input[name="emerg_contact.address.phone"]')).toHaveValue('555-555-0100');
    expect(container.querySelector('input[name="emerg_contact.address.phone_mbl"]')).toHaveValue('555-555-0188');
    expect(container.querySelector('input[name="emerg_contact.address.email"]')).toHaveValue('pat.existing@example.com');
    expect(container.querySelector('input[name="emerg_contact.name"]')).toHaveValue('Pat Sample');
    expect(container.querySelector('input[name="emerg_contact.relation"]')).toHaveValue('Spouse');
    expect(screen.getByTestId('vet-street-snapshot')).toHaveTextContent('123 Main St');
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('V2 and V3 fill Alternate Contact fields from the right source including unsaved edits', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const defaults = createContactDefaults();

    const { container } = render(<CopyFormHarness defaultValues={defaults} onSubmit={onSubmit} />);

    // Edit veteran street in form state and copy via V2
    await user.click(screen.getByRole('button', { name: 'Edit Vet Street' }));
    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to alternate contact' })
    );

    expect(container.querySelector('input[name="alt_contact.address.street"]')).toHaveValue('789 Pine Rd');
    expect(container.querySelector('input[name="alt_contact.address.city"]')).toHaveValue('Anytown');
    expect(container.querySelector('input[name="alt_contact.address.phone"]')).toHaveValue('555-555-0100');
    expect(container.querySelector('input[name="alt_contact.address.email"]')).toHaveValue('');

    // Enter unsaved emergency contact values and copy via V3 (should overwrite differing alt values after confirmation)
    await user.type(
      container.querySelector('input[name="emerg_contact.address.street"]'),
      '200 Oak Ave'
    );
    await user.type(
      container.querySelector('input[name="emerg_contact.address.city"]'),
      'Sampleville'
    );
    await user.type(
      container.querySelector('input[name="emerg_contact.address.email"]'),
      'pat.sample@example.com'
    );

    await user.click(
      screen.getByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    );

    const dialog = screen.getByRole('dialog', { name: 'Replace existing contact address?' });
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(container.querySelector('input[name="alt_contact.address.street"]')).toHaveValue('200 Oak Ave');
    expect(container.querySelector('input[name="alt_contact.address.city"]')).toHaveValue('Sampleville');
    expect(container.querySelector('input[name="alt_contact.address.email"]')).toHaveValue('pat.sample@example.com');
    expect(container.querySelector('input[name="alt_contact.name"]')).toHaveValue('Alex Sample');
    expect(container.querySelector('input[name="alt_contact.relation"]')).toHaveValue('Sibling');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('confirms before overwriting differing non-empty targets; Cancel and Esc leave fields unchanged and Replace overwrites', async () => {
    const user = userEvent.setup();
    const defaults = createContactDefaults({
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        phone_day: '555-555-0100',
        phone_mbl: '',
      },
      emerg_contact: {
        address: {
          street: '999 Old Rd',
          city: 'Oldtown',
          state: 'WI',
          zip: '',
          phone: '555-555-0100',
          phone_mbl: '555-555-0177',
        },
      },
    });

    const { container } = render(<CopyFormHarness defaultValues={defaults} />);

    const copyBtn = screen.getByRole('button', { name: 'Copy veteran address to emergency contact' });
    await user.click(copyBtn);

    let dialog = screen.getByRole('dialog', { name: 'Replace existing contact address?' });
    expect(dialog).toHaveAttribute('aria-labelledby');
    expect(dialog).toHaveAttribute('aria-describedby');
    expect(within(dialog).getByText(/This will replace: Street Address, City\./)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();

    // Cancel changes nothing
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(container.querySelector('input[name="emerg_contact.address.street"]')).toHaveValue('999 Old Rd');
    expect(container.querySelector('input[name="emerg_contact.address.zip"]')).toHaveValue('');
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('false');

    // Esc closes with no change
    await user.click(copyBtn);
    dialog = screen.getByRole('dialog', { name: 'Replace existing contact address?' });
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(container.querySelector('input[name="emerg_contact.address.street"]')).toHaveValue('999 Old Rd');
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('false');

    // Replace overwrites differing fields and preserves targets where source was empty
    await user.click(copyBtn);
    dialog = screen.getByRole('dialog', { name: 'Replace existing contact address?' });
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(container.querySelector('input[name="emerg_contact.address.street"]')).toHaveValue('123 Main St');
    expect(container.querySelector('input[name="emerg_contact.address.city"]')).toHaveValue('Anytown');
    expect(container.querySelector('input[name="emerg_contact.address.zip"]')).toHaveValue('53703');
    expect(container.querySelector('input[name="emerg_contact.address.phone_mbl"]')).toHaveValue('555-555-0177');
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('true');

    await waitFor(() => {
      expect(container.querySelector('input[name="emerg_contact.address.street"]')).toHaveFocus();
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Emergency contact address filled from veteran address.'
    );
  });

  test('keeps the form clean and shows no dialog when target fields already match source values', async () => {
    const user = userEvent.setup();
    const defaults = createContactDefaults({
      emerg_contact: {
        address: {
          street: '123 Main St',
          city: 'Anytown',
          state: 'WI',
          zip: '53703',
          phone: '555-555-0100',
          phone_mbl: '555-555-0101',
        },
      },
    });

    render(<CopyFormHarness defaultValues={defaults} />);

    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('false');
  });

  test('moves focus to the first changed target field and announces the copy in a polite live region', async () => {
    const user = userEvent.setup();
    const defaults = createContactDefaults({
      emerg_contact: {
        address: {
          street: '123 Main St', // already matches so City is first field that changes
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
        },
      },
    });

    const { container } = render(<CopyFormHarness defaultValues={defaults} />);

    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    );

    await waitFor(() => {
      expect(container.querySelector('input[name="emerg_contact.address.city"]')).toHaveFocus();
    });
    const liveRegion = screen.getByRole('status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    expect(liveRegion).toHaveTextContent('Emergency contact address filled from veteran address.');

    // Also verify V2 announcement & focus
    await user.click(
      screen.getByRole('button', { name: 'Copy veteran address to alternate contact' })
    );
    await waitFor(() => {
      expect(container.querySelector('input[name="alt_contact.address.street"]')).toHaveFocus();
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Alternate contact address filled from veteran address.'
    );
  });

  test('disables buttons with visible aria-describedby helper text when all mapped source fields are empty', () => {
    const emptyAddressDefaults = createContactDefaults({
      address: {
        street: '',
        city: '',
        state: '',
        zip: '',
        county: 'Example County',
        phone_day: '',
        phone_mbl: '',
        phone_eve: '555-555-0102',
        email: 'vet.sample@example.com',
      },
    });

    render(<CopyFormHarness defaultValues={emptyAddressDefaults} />);

    const v1 = screen.getByRole('button', { name: 'Copy veteran address to emergency contact' });
    const v2 = screen.getByRole('button', { name: 'Copy veteran address to alternate contact' });
    const v3 = screen.getByRole('button', {
      name: 'Copy emergency contact address to alternate contact',
    });

    expect(v1).toBeDisabled();
    expect(v2).toBeDisabled();
    expect(v3).toBeDisabled();

    const v1HelperId = v1.getAttribute('aria-describedby');
    const v2HelperId = v2.getAttribute('aria-describedby');
    const v3HelperId = v3.getAttribute('aria-describedby');

    expect(v1HelperId).toBeTruthy();
    expect(v2HelperId).toBeTruthy();
    expect(v3HelperId).toBeTruthy();
    expect(document.getElementById(v1HelperId)).toHaveTextContent('No veteran address to copy.');
    expect(document.getElementById(v2HelperId)).toHaveTextContent('No veteran address to copy.');
    expect(document.getElementById(v3HelperId)).toHaveTextContent(
      'No emergency contact address to copy.'
    );
  });

  test('hides copy buttons when canWrite is false and renders them disabled without empty-source helper text when disabled is true', () => {
    const defaults = createContactDefaults({
      emerg_contact: {
        address: {
          street: '200 Oak Ave',
          city: 'Sampleville',
          state: 'WI',
          zip: '53704',
          phone: '555-555-0110',
          phone_mbl: '',
          email: '',
        },
      },
    });

    const { rerender } = render(<CopyFormHarness defaultValues={defaults} canWrite={false} />);

    expect(
      screen.queryByRole('button', { name: 'Copy veteran address to emergency contact' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Copy veteran address to alternate contact' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    ).not.toBeInTheDocument();

    rerender(<CopyFormHarness defaultValues={defaults} canWrite disabled />);

    expect(
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy veteran address to alternate contact' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Copy emergency contact address to alternate contact' })
    ).toBeDisabled();
    expect(screen.queryByText('No veteran address to copy.')).not.toBeInTheDocument();
    expect(screen.queryByText('No emergency contact address to copy.')).not.toBeInTheDocument();
  });

  test('keeps a 44px mobile touch target on xs screens for each copy button', () => {
    renderWithTheme(<CopyFormHarness defaultValues={createContactDefaults()} />);

    const buttons = [
      screen.getByRole('button', { name: 'Copy veteran address to emergency contact' }),
      screen.getByRole('button', { name: 'Copy veteran address to alternate contact' }),
      screen.getByRole('button', { name: 'Copy emergency contact address to alternate contact' }),
    ];

    for (const button of buttons) {
      const tokenHeight = responsiveToken(button, '--Button-minHeight').xs;
      const minHeight = responsiveToken(button, 'min-height').xs;
      expect(tokenHeight === '44px' || minHeight === '44px').toBe(true);
    }
  });
});
