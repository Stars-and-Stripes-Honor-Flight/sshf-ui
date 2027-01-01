import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { renderWithTheme, responsiveToken } from '@/test/theme-render';

import { FormTextField } from '../form-text-field';
import { field, inputRoot } from './grid-size';

function Harness({ fieldProps }) {
  const { control } = useForm({ defaultValues: { notes: '', phone: '' } });
  return <FormTextField control={control} {...fieldProps} />;
}

describe('FormTextField shared wrapper (#335, #338)', () => {
  test('defaults to the theme height and still honors an explicit size="small"', () => {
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
    // This theme's default input is 40px. size="small" is 32px, so the wrapper must not force it.
    expect(inputRoot(notes)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(notes).toHaveAttribute('placeholder', 'Add medical notes…');
    expect(screen.getByText('Medical Notes')).toBeInTheDocument();

    rerender(
      <Harness
        fieldProps={{
          name: 'notes',
          label: 'Medical Notes',
          size: 'small',
          placeholder: 'Add medical notes…',
        }}
      />
    );

    const small = field(container, 'notes');
    expect(inputRoot(small)).toHaveClass('MuiInputBase-sizeSmall');
    expect(small).toHaveAttribute('placeholder', 'Add medical notes…');
  });

  test('merges a caller className onto the input instead of replacing its classes', () => {
    const { container } = render(
      <Harness
        fieldProps={{
          name: 'notes',
          label: 'Medical Notes',
          className: 'caller-notes',
        }}
      />
    );

    const root = inputRoot(field(container, 'notes'));
    expect(root).toHaveClass('caller-notes');
    expect(root).toHaveClass('MuiInputBase-root');
  });

  test('forwards placeholder on the phone input and leaves the default height', () => {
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
    expect(inputRoot(phone)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(phone).toHaveAttribute('placeholder', '608-555-0100');
  });

  test('keeps native inputProps on the input and InputProps on the outlined control', () => {
    const { container } = render(
      <Harness
        fieldProps={{
          name: 'notes',
          label: 'Created At',
          inputProps: { 'aria-label': 'Created at value', maxLength: 40 },
          InputProps: {
            readOnly: true,
            startAdornment: <span data-testid="notes-adornment">i</span>,
          },
        }}
      />
    );

    const notes = field(container, 'notes');
    expect(notes).toHaveAttribute('aria-label', 'Created at value');
    expect(notes).toHaveAttribute('maxLength', '40');
    expect(notes).toHaveAttribute('readOnly');
    expect(notes).not.toHaveAttribute('startAdornment');
    expect(screen.getByTestId('notes-adornment')).toBeInTheDocument();
  });
});

describe('FormTextField label association (#324)', () => {
  test('clicking the text field label focuses the input', async () => {
    const user = userEvent.setup();
    render(<Harness fieldProps={{ name: 'notes', label: 'Medical Notes' }} />);

    const input = screen.getByLabelText('Medical Notes');
    await user.click(screen.getByText('Medical Notes'));

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('name', 'notes');
  });

  test('clicking the phone field label focuses the phone input', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        fieldProps={{
          name: 'phone',
          label: 'Day Phone',
          phone: true,
        }}
      />
    );

    const input = screen.getByLabelText('Day Phone');
    await user.click(screen.getByText('Day Phone'));

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('name', 'phone');
  });

  test('gives two fields with the same label distinct input ids', () => {
    function TwoFields() {
      const { control } = useForm({ defaultValues: { first: '', second: '' } });
      return (
        <>
          <FormTextField control={control} name="first" label="Relationship" />
          <FormTextField control={control} name="second" label="Relationship" />
        </>
      );
    }

    render(<TwoFields />);

    const inputs = screen.getAllByLabelText('Relationship');
    expect(inputs).toHaveLength(2);
    expect(inputs[0].id).toBeTruthy();
    expect(inputs[1].id).toBeTruthy();
    expect(inputs[0].id).not.toBe(inputs[1].id);
  });
});

describe('FormTextField grid wrapper and label action (#324)', () => {
  test('wraps the field in a Grid item by default', () => {
    render(<Harness fieldProps={{ name: 'notes', label: 'Medical Notes' }} />);

    const input = screen.getByLabelText('Medical Notes');
    expect(input.closest('.MuiGrid2-root')).not.toBeNull();
  });

  test('omits the Grid wrapper when gridProps is false', () => {
    render(<Harness fieldProps={{ name: 'notes', label: 'Medical Notes', gridProps: false }} />);

    const input = screen.getByLabelText('Medical Notes');
    expect(input.closest('.MuiGrid2-root')).toBeNull();
  });

  test('places an optional label action on the same row as the label', async () => {
    const user = userEvent.setup();
    renderWithTheme(
      <Harness
        fieldProps={{
          name: 'notes',
          label: 'Guardian Preference Notes',
          multiline: true,
          labelAction: <button type="button">Search for Guardian</button>,
        }}
      />
    );

    const label = screen.getByText('Guardian Preference Notes').closest('label');
    const action = screen.getByRole('button', { name: 'Search for Guardian' });
    const actionWrapper = action.parentElement;

    expect(action.closest('label')).toBeNull();
    expect(label.parentElement).toContainElement(action);
    expect(responsiveToken(label.parentElement, 'flexDirection').xs).toBe('column');
    expect(responsiveToken(label.parentElement, 'flexDirection').sm).toBe('row');
    expect(responsiveToken(label.parentElement, 'minHeight').xs).toBe('80px');
    expect(responsiveToken(actionWrapper, 'minHeight').xs).toBe('44px');

    await user.click(screen.getByText('Guardian Preference Notes'));
    expect(screen.getByLabelText('Guardian Preference Notes')).toHaveFocus();
  });
});
