import React from 'react';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { AddressFields } from '../address-fields';
import { NameFields } from '../name-fields';
import { expectDesktopSpan, expectStackedFullWidth, field, inputRoot } from './grid-size';

const textFieldSizes = [];

jest.mock('../form-text-field', () => {
  const React = require('react');
  const actual = jest.requireActual('../form-text-field');
  return {
    FormTextField: (props) => {
      textFieldSizes.push(props.size);
      return React.createElement(actual.FormTextField, props);
    },
  };
});

function NameHarness() {
  const { control, formState } = useForm({
    defaultValues: { name: { first: '', middle: '', last: '', nickname: '' } },
  });
  return <NameFields control={control} errors={formState.errors} />;
}

function AddressHarness() {
  const { control, formState } = useForm({
    defaultValues: {
      address: { street: '', city: '', state: '', zip: '', phone_day: '', email: '' },
    },
  });
  return <AddressFields control={control} errors={formState.errors} />;
}

describe('NameFields and AddressFields column widths (#338)', () => {
  beforeEach(() => {
    textFieldSizes.length = 0;
  });

  test('name fields use the wrapper default height and Grid2 size spans', () => {
    const { container } = render(<NameHarness />);

    const first = field(container, 'name.first');
    expect(inputRoot(first)).not.toHaveClass('MuiInputBase-sizeSmall');
    expectStackedFullWidth(first);
    expectDesktopSpan(first, { min: 4, max: 6 });
    expect(screen.getByText('First Name')).toBeInTheDocument();

    // Height comes from the wrapper default, not a size prop at this call site.
    expect(textFieldSizes.length).toBeGreaterThan(0);
    expect(textFieldSizes.every((size) => size === undefined)).toBe(true);
  });

  test('address fields stack full width on xs and use short desktop spans for state and ZIP', () => {
    const { container } = render(<AddressHarness />);

    const street = field(container, 'address.street');
    const state = field(container, 'address.state');
    const zip = field(container, 'address.zip');

    expectStackedFullWidth(street);
    expectDesktopSpan(street, { min: 12, max: 12 });

    expectStackedFullWidth(state);
    expectDesktopSpan(state, { min: 2, max: 3 });
    expectStackedFullWidth(zip);
    expectDesktopSpan(zip, { min: 2, max: 3 });

    expect(inputRoot(state)).not.toHaveClass('MuiInputBase-sizeSmall');
  });
});
