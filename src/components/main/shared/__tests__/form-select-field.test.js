import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  test('defaults to the theme height and still honors an explicit size="small"', () => {
    const { container, rerender } = render(
      <Harness fieldProps={{ name: 'branch', label: 'Branch', inputProps: { 'data-branch-input': 'yes' } }} />
    );

    const branch = field(container, 'branch');
    expect(inputRoot(branch)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(branch).toHaveAttribute('data-branch-input', 'yes');
    expect(screen.getByText('Branch')).toBeInTheDocument();

    rerender(
      <Harness
        fieldProps={{
          name: 'branch',
          label: 'Branch',
          size: 'small',
          inputProps: { 'data-branch-input': 'yes' },
        }}
      />
    );

    const small = field(container, 'branch');
    expect(inputRoot(small)).toHaveClass('MuiInputBase-sizeSmall');
    expect(small).toHaveAttribute('data-branch-input', 'yes');
  });

  test('merges a caller className onto the select instead of replacing its classes', () => {
    const { container } = render(
      <Harness fieldProps={{ name: 'branch', label: 'Branch', className: 'caller-branch' }} />
    );

    const root = inputRoot(field(container, 'branch'));
    expect(root).toHaveClass('caller-branch');
    expect(root).toHaveClass('MuiInputBase-root');
  });
});

describe('FormSelectField label association (#324)', () => {
  test('names the select from its label and opens it from the label', async () => {
    const user = userEvent.setup();
    render(<Harness fieldProps={{ name: 'branch', label: 'Branch' }} />);

    const select = screen.getByRole('combobox', { name: 'Branch' });
    const label = screen.getByText('Branch').closest('label');

    expect(label).toHaveAttribute('for', select.getAttribute('id'));

    await user.click(screen.getByText('Branch'));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Army' })).toBeInTheDocument();
  });
});
