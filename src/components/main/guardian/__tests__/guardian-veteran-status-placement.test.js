import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';
import { EssentialInfoSection } from '../essential-info-section';

/**
 * Issue #276: guardian veteran status and service details move into
 * Personal Information and leave Medical Information. Field names stay
 * notes.service and notes.other. Occupation is not part of this move.
 */
describe('Guardian veteran status placement (issue #276)', () => {
  let getValues;

  function Harness() {
    const methods = useForm({
      defaultValues: {
        name: { first: 'Nina', middle: 'Q', last: 'Ng', nickname: 'N' },
        birth_date: '1952-04-04',
        gender: 'F',
        shirt: { size: 'M' },
        occupation: 'Teacher',
        notes: { service: 'Y', other: 'Navy, 1968-1970' },
        medical: {
          level: 'A',
          food_restriction: 'None',
          can_push: false,
          can_lift: false,
          limitations: '',
          experience: '',
          release: false,
          form: false,
        },
      },
    });
    getValues = methods.getValues;

    return (
      <EssentialInfoSection
        control={methods.control}
        errors={{}}
        guardian={{}}
        onOpenHistory={() => {}}
        flightOptions={[]}
      />
    );
  }

  function cardByTitle(title) {
    const heading = screen.getByText(title);
    const card = heading.closest('.MuiCard-root');
    expect(card).not.toBeNull();
    return card;
  }

  function controlByLabel(card, label) {
    const labelNode = within(card).getByText(label);
    const control = labelNode.closest('.MuiFormControl-root');
    expect(control).not.toBeNull();
    return control;
  }

  test('shows Are you a veteran? and Service Details in Personal Information, still bound to notes.service and notes.other', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const personal = cardByTitle('Personal Information');
    const medical = cardByTitle('Medical Information');

    expect(within(medical).queryByText('Are you a veteran?')).not.toBeInTheDocument();
    expect(within(medical).queryByText('Service Details')).not.toBeInTheDocument();
    expect(within(medical).getByText('Occupation')).toBeInTheDocument();
    expect(medical.querySelector('[name="occupation"]')).not.toBeNull();

    const serviceControl = controlByLabel(personal, 'Are you a veteran?');
    const service = within(serviceControl).getByRole('combobox');
    expect(service).toHaveTextContent('Yes');
    expect(serviceControl.querySelector('[name="notes.service"]')).not.toBeNull();

    const detailsControl = controlByLabel(personal, 'Service Details');
    const details = detailsControl.querySelector('[name="notes.other"]');
    expect(details).not.toBeNull();
    expect(details).toHaveValue('Navy, 1968-1970');

    await user.click(service);
    await user.click(screen.getByRole('option', { name: 'No' }));
    await user.clear(details);
    await user.type(details, 'None');

    expect(getValues('notes.service')).toBe('N');
    expect(getValues('notes.other')).toBe('None');
  });
});
