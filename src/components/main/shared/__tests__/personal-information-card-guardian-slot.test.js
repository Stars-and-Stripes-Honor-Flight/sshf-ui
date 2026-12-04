import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';
import { PersonalInformationCard } from '../personal-information-card';

/**
 * Issue #276: PersonalInformationCard stays shared. Guardian-only fields
 * arrive through the card's children slot and are omitted for veterans.
 */
describe('PersonalInformationCard guardian slot (issue #276)', () => {
  function Harness({ children }) {
    const { control } = useForm({
      defaultValues: {
        name: { first: 'Ada', middle: '', last: 'Lovelace', nickname: '' },
        birth_date: '1940-01-01',
        gender: 'F',
      },
    });

    return (
      <PersonalInformationCard control={control} errors={{}}>
        {children}
      </PersonalInformationCard>
    );
  }

  function personalCard() {
    const title = screen.getByText('Personal Information');
    const card = title.closest('.MuiCard-root');
    expect(card).not.toBeNull();
    return card;
  }

  test('renders children inside the Personal Information card', () => {
    render(
      <Harness>
        <div>
          <label htmlFor="notes.service">Are you a veteran?</label>
          <select id="notes.service" name="notes.service" defaultValue="Y">
            <option value="N">No</option>
            <option value="Y">Yes</option>
          </select>
          <label htmlFor="notes.other">Service Details</label>
          <textarea id="notes.other" name="notes.other" defaultValue="Navy, 1968-1970" />
        </div>
      </Harness>
    );

    const card = within(personalCard());
    expect(card.getByLabelText('Are you a veteran?')).toHaveAttribute('name', 'notes.service');
    expect(card.getByLabelText('Service Details')).toHaveAttribute('name', 'notes.other');
    expect(card.getByText('First Name')).toBeInTheDocument();
    expect(card.getByText('Gender')).toBeInTheDocument();
  });

  test('renders the veteran card without guardian veteran status or service details', () => {
    render(<Harness />);

    const card = within(personalCard());
    expect(card.getByText('First Name')).toBeInTheDocument();
    expect(card.getByText('Middle Name')).toBeInTheDocument();
    expect(card.getByText('Last Name')).toBeInTheDocument();
    expect(card.getByText('Nickname')).toBeInTheDocument();
    expect(card.getByText(/^Birth Date/)).toBeInTheDocument();
    expect(card.getByText('Gender')).toBeInTheDocument();
    expect(card.queryByText('Are you a veteran?')).not.toBeInTheDocument();
    expect(card.queryByText('Service Details')).not.toBeInTheDocument();
    expect(card.queryByLabelText('Application Shirt Size')).not.toBeInTheDocument();
  });
});
