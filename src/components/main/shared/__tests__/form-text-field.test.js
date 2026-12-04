import React from 'react';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { FormTextField } from '../form-text-field';
import { field, inputRoot } from './grid-size';

function Harness({ fieldProps }) {
  const { control } = useForm({ defaultValues: { notes: '', phone: '' } });
  return <FormTextField control={control} {...fieldProps} />;
}

describe('FormTextField shared wrapper (#335, #338)', () => {
  test('defaults to size="small" and forwards size plus other props to the input', () => {
    const { container, rerender } = render(
      <Harness
        fieldProps={{
          name: 'notes',
          label: 'Medical Notes',
          placeholder: 'Add medical notes…',
        }}
      />
    );

    const notes = field(container, 'notes');
    // Callers must not set the height. The wrapper owns the 40px / size="small" default.
    expect(inputRoot(notes)).toHaveClass('MuiInputBase-sizeSmall');
    expect(notes).toHaveAttribute('placeholder', 'Add medical notes…');
    expect(screen.getByText('Medical Notes')).toBeInTheDocument();

    rerender(
      <Harness
        fieldProps={{
          name: 'notes',
          label: 'Medical Notes',
          size: 'medium',
          placeholder: 'Add medical notes…',
        }}
      />
    );

    const medium = field(container, 'notes');
    // An explicit size must win, which only happens when `...other` is passed through.
    expect(inputRoot(medium)).toHaveClass('MuiInputBase-sizeMedium');
    expect(inputRoot(medium)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(medium).toHaveAttribute('placeholder', 'Add medical notes…');
  });

  test('forwards size and placeholder on the phone input path as well', () => {
    const { container } = render(
      <Harness
        fieldProps={{
          name: 'phone',
          label: 'Day Phone',
          phone: true,
          placeholder: '608-555-0100',
        }}
      />
    );

    const phone = field(container, 'phone');
    expect(inputRoot(phone)).toHaveClass('MuiInputBase-sizeSmall');
    expect(phone).toHaveAttribute('placeholder', '608-555-0100');
  });
});
