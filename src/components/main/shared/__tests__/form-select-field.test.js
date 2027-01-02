import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { emotionCss, renderWithTheme } from '@/test/theme-render';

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

    await user.keyboard('{Escape}');
    expect(select).toHaveFocus();
  });

  test('does not open the select from a non-primary label click', async () => {
    const user = userEvent.setup();
    render(<Harness fieldProps={{ name: 'branch', label: 'Branch' }} />);

    await user.pointer({ keys: '[MouseRight]', target: screen.getByText('Branch') });

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

describe('FormSelectField grid wrapper and option props (#324)', () => {
  test('wraps the field in a Grid item by default', () => {
    render(<Harness fieldProps={{ name: 'branch', label: 'Branch' }} />);

    const select = screen.getByRole('combobox', { name: 'Branch' });
    expect(select.closest('.MuiGrid2-root')).not.toBeNull();
  });

  test('omits the Grid wrapper when gridProps is false', () => {
    render(<Harness fieldProps={{ name: 'branch', label: 'Branch', gridProps: false }} />);

    const select = screen.getByRole('combobox', { name: 'Branch' });
    expect(select.closest('.MuiGrid2-root')).toBeNull();
  });

  test('honors option disabled and sx without changing the selected value', async () => {
    const user = userEvent.setup();

    function DisabledOptionHarness() {
      const { control } = useForm({ defaultValues: { branch: 'Army' } });
      return (
        <FormSelectField
          control={control}
          name="branch"
          label="Branch"
          options={[
            { value: 'Army', label: 'Army' },
            {
              value: 'Navy',
              label: 'Navy',
              disabled: true,
              sx: { opacity: 0.5, textDecoration: 'line-through' },
            },
          ]}
        />
      );
    }

    renderWithTheme(<DisabledOptionHarness />);

    const select = screen.getByRole('combobox', { name: 'Branch' });
    expect(select).toHaveTextContent('Army');

    await user.click(select);
    const navy = await screen.findByRole('option', { name: 'Navy' });
    expect(navy).toHaveAttribute('aria-disabled', 'true');

    const navyCss = emotionCss(navy)
      .map((rule) => rule.text)
      .join('\n');
    expect(navyCss).toMatch(/opacity:\s*0\.5/);
    expect(navyCss).toMatch(/text-decoration:\s*line-through/);

    await expect(user.click(navy)).rejects.toThrow(/pointer-events/);
    expect(select).toHaveTextContent('Army');
  });
});
