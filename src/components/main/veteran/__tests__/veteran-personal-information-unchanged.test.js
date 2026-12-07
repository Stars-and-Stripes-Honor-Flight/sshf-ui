import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';
import { EssentialInfoSection } from '../essential-info-section';

/**
 * Issue #276: the veteran edit form does not gain the guardian fields.
 * Personal Information stays the fields it already renders.
 */
describe('Veteran Personal Information card (issue #276)', () => {
  function Harness() {
    const { control } = useForm({
      defaultValues: {
        name: { first: 'John', middle: 'A', last: 'Doe', nickname: 'Johnny' },
        birth_date: '1945-01-01',
        gender: 'M',
        shirt: { size: 'L' },
        service: { branch: 'Army', rank: 'E5', dates: '1965-1970', activity: 'Infantry' },
      },
    });

    return (
      <EssentialInfoSection
        control={control}
        errors={{}}
        veteran={{}}
        onOpenHistory={() => {}}
        flightOptions={[]}
      />
    );
  }

  test('keeps the existing personal fields and does not show guardian veteran status or service details', () => {
    render(<Harness />);

    const heading = screen.getByText('Personal Information');
    const card = heading.closest('.MuiCard-root');
    expect(card).not.toBeNull();
    const personal = within(card);

    expect(personal.getByText('First Name')).toBeInTheDocument();
    expect(personal.getByText('Middle Name')).toBeInTheDocument();
    expect(personal.getByText('Last Name')).toBeInTheDocument();
    expect(personal.getByText('Nickname')).toBeInTheDocument();
    expect(personal.getByText(/^Birth Date/)).toBeInTheDocument();
    expect(personal.getByText('Gender')).toBeInTheDocument();
    expect(personal.getByText('Application Shirt Size')).toBeInTheDocument();

    expect(personal.queryByText('Are you a veteran?')).not.toBeInTheDocument();
    expect(personal.queryByText('Service Details')).not.toBeInTheDocument();
    expect(card.querySelector('[name="notes.service"]')).toBeNull();
    expect(card.querySelector('[name="notes.other"]')).toBeNull();

    const serviceCard = screen.getByText('Service Information').closest('.MuiCard-root');
    expect(within(serviceCard).getByText('Branch')).toBeInTheDocument();
  });
});
