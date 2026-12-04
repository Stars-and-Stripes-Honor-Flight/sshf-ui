import React from 'react';
import { render } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { AddressInformationCard } from '../address-information-card';
import { PersonalInformationCard } from '../personal-information-card';
import { expectDesktopSpan, expectStackedFullWidth, field, inputRoot } from './grid-size';

function renderPersonal() {
  function Harness() {
    const { control } = useForm({
      defaultValues: {
        name: { first: '', middle: '', last: '', nickname: '' },
        birth_date: '',
        gender: 'M',
        shirt: { size: '' },
      },
    });
    return (
      <PersonalInformationCard
        control={control}
        errors={{}}
        shirtSizeOptions={[{ value: 'M', label: 'Medium' }]}
      />
    );
  }
  return render(<Harness />);
}

function renderAddress() {
  function Harness() {
    const { control } = useForm({
      defaultValues: { address: { street: '', city: '', state: '', zip: '', phone_day: '', email: '' } },
    });
    return <AddressInformationCard control={control} errors={{}} />;
  }
  return render(<Harness />);
}

describe('Shared record cards (#338)', () => {
  test('personal information card is a flat card with stacked, sized fields', () => {
    const { container } = renderPersonal();
    const card = container.querySelector('.MuiCard-root');
    expect(card).toHaveClass('MuiPaper-outlined');
    expect(card.className).not.toMatch(/MuiPaper-elevation/);

    const first = field(container, 'name.first');
    const gender = field(container, 'gender');
    const shirt = field(container, 'shirt.size');

    expect(inputRoot(first)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(inputRoot(gender)).not.toHaveClass('MuiInputBase-sizeSmall');
    expectStackedFullWidth(first);
    expectDesktopSpan(first, { min: 4, max: 6 });
    expectStackedFullWidth(gender);
    expectDesktopSpan(gender, { min: 2, max: 3 });
    expectStackedFullWidth(shirt);
    expectDesktopSpan(shirt, { min: 2, max: 3 });
  });

  test('address card stacks full width on xs and keeps state and ZIP short on desktop', () => {
    const { container } = renderAddress();
    const card = container.querySelector('.MuiCard-root');
    expect(card).toHaveClass('MuiPaper-outlined');

    const street = field(container, 'address.street');
    const state = field(container, 'address.state');
    const zip = field(container, 'address.zip');
    expectStackedFullWidth(street);
    expectStackedFullWidth(state);
    expectDesktopSpan(state, { min: 2, max: 3 });
    expectStackedFullWidth(zip);
    expectDesktopSpan(zip, { min: 2, max: 3 });
    expect(inputRoot(street)).not.toHaveClass('MuiInputBase-sizeSmall');
  });
});
