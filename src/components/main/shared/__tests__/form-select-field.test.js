import React from 'react';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { FormSelectField } from '../form-select-field';
import { field, inputRoot } from './grid-size';

const OPTIONS = [
  { value: 'Army', label: 'Army' },
  { value: 'Navy', label: 'Navy' },
];

function Harness({ fieldProps }) {
  const { control } = useForm({ defaultValues: { branch: '' } });
  return <FormSelectField control={control} options={OPTIONS} {...fieldProps} />;
}

describe('FormSelectField shared wrapper (#335, #338)', () => {
  test('defaults to size="small" and still forwards an explicit size and other props', () => {
    const { container, rerender } = render(
      <Harness fieldProps={{ name: 'branch', label: 'Branch', inputProps: { 'data-branch-input': 'yes' } }} />
    );

    const branch = field(container, 'branch');
    expect(inputRoot(branch)).toHaveClass('MuiInputBase-sizeSmall');
    expect(branch).toHaveAttribute('data-branch-input', 'yes');
    expect(screen.getByText('Branch')).toBeInTheDocument();

    rerender(
      <Harness
        fieldProps={{
          name: 'branch',
          label: 'Branch',
          size: 'medium',
          inputProps: { 'data-branch-input': 'yes' },
        }}
      />
    );

    const medium = field(container, 'branch');
    expect(inputRoot(medium)).toHaveClass('MuiInputBase-sizeMedium');
    expect(inputRoot(medium)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(medium).toHaveAttribute('data-branch-input', 'yes');
  });
});
