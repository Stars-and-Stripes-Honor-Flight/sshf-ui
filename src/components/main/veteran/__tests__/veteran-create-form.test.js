import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { VeteranCreateForm } from '../veteran-create-form';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/core/toaster';

// Mock dependencies
jest.mock('@/lib/api');
jest.mock('next/navigation');
jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn()
  }
}));

async function selectMuiOption(user, container, fieldName, optionName) {
  const hiddenInput = container.querySelector(`[name="${fieldName}"]`);
  const selectDisplay = hiddenInput.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
  fireEvent.mouseDown(selectDisplay);
  await user.click(await screen.findByRole('option', { name: optionName }));
}

describe('VeteranCreateForm', () => {
  const mockPush = jest.fn();
  const mockCreateVeteran = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    useRouter.mockReturnValue({
      push: mockPush
    });

    api.createVeteran = mockCreateVeteran;
  });

  async function fillValidForm(user, container) {
    fireEvent.change(container.querySelector('input[name="name.first"]'), { target: { value: 'John' } });
    fireEvent.change(container.querySelector('input[name="name.last"]'), { target: { value: 'Smith' } });
    fireEvent.change(container.querySelector('input[name="birth_date"]'), { target: { value: '1950-01-01' } });

    await selectMuiOption(user, container, 'service.branch', 'Army');
    await selectMuiOption(user, container, 'vet_type', 'Vietnam');

    fireEvent.change(container.querySelector('input[name="address.street"]'), { target: { value: '123 Main St' } });
    fireEvent.change(container.querySelector('input[name="address.city"]'), { target: { value: 'Madison' } });
    fireEvent.change(container.querySelector('input[name="address.county"]'), { target: { value: 'Dane' } });
    fireEvent.change(container.querySelector('input[name="address.state"]'), { target: { value: 'WI' } });
    fireEvent.change(container.querySelector('input[name="address.zip"]'), { target: { value: '53703' } });
    fireEvent.change(container.querySelector('input[name="address.phone_day"]'), { target: { value: '608-555-1234' } });
  }

  test('offers Cold War and Gulf War after Vietnam in the war era dropdown', async () => {
    const { container } = render(<VeteranCreateForm />);
    const hiddenInput = container.querySelector('[name="vet_type"]');
    const selectDisplay = hiddenInput.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
    fireEvent.mouseDown(selectDisplay);

    const listbox = await screen.findByRole('listbox');
    const options = within(listbox).getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual([
      'Select war era',
      'WWII',
      'Korea',
      'Vietnam',
      'Cold War',
      'Gulf War',
      'Afghanistan',
      'Iraq',
      'Other',
    ]);
  });

  test('shows birth date label without age initially', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 23));

    render(<VeteranCreateForm />);

    expect(screen.getByText('Birth Date')).toBeInTheDocument();
    expect(screen.queryByText(/\(Age:/)).not.toBeInTheDocument();

    jest.useRealTimers();
  });

  test('shows calculated age in the birth date label when a valid date is entered', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 23));

    const { container } = render(<VeteranCreateForm />);
    const birthInput = container.querySelector('input[name="birth_date"]');
    fireEvent.change(birthInput, { target: { value: '1950-01-01' } });

    expect(screen.getByText('Birth Date (Age: 76)')).toBeInTheDocument();

    jest.useRealTimers();
  });

  test('renders basic info, address fields, and the Create button', () => {
    const { container } = render(<VeteranCreateForm />);

    expect(container.querySelector('input[name="name.first"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="name.last"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="birth_date"]')).toBeInTheDocument();
    expect(container.querySelector('[name="gender"]')).toBeInTheDocument();
    expect(container.querySelector('[name="service.branch"]')).toBeInTheDocument();
    expect(container.querySelector('[name="vet_type"]')).toBeInTheDocument();

    expect(container.querySelector('input[name="address.street"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="address.city"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="address.county"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="address.state"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="address.zip"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="address.phone_day"]')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /create veteran/i })).toBeInTheDocument();
  });

  test('submits valid data and creates a veteran', async () => {
    const user = userEvent.setup();
    mockCreateVeteran.mockResolvedValue({ _id: 'veteran-123' });

    const { container } = render(<VeteranCreateForm />);
    await fillValidForm(user, container);

    await user.click(screen.getByRole('button', { name: /create veteran/i }));

    await waitFor(() => {
      expect(mockCreateVeteran).toHaveBeenCalledTimes(1);
    });

    const payload = mockCreateVeteran.mock.calls[0][0];
    expect(payload).toEqual(
      expect.objectContaining({
        type: 'Veteran',
        name: expect.objectContaining({ first: 'John', last: 'Smith' }),
        birth_date: '1950-01-01',
        gender: 'M',
        address: expect.objectContaining({
          street: '123 Main St',
          city: 'Madison',
          county: 'Dane',
          state: 'WI',
          zip: '53703',
          phone_day: '608-555-1234'
        })
      })
    );

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Veteran created');
      expect(mockPush).toHaveBeenCalledWith('/veterans/details?id=veteran-123');
    });
  });

  test('blocks submit when birth date is empty and shows a validation error', async () => {
    const user = userEvent.setup();
    const { container } = render(<VeteranCreateForm />);

    fireEvent.change(container.querySelector('input[name="name.first"]'), { target: { value: 'John' } });
    fireEvent.change(container.querySelector('input[name="name.last"]'), { target: { value: 'Smith' } });
    await selectMuiOption(user, container, 'service.branch', 'Army');
    await selectMuiOption(user, container, 'vet_type', 'Vietnam');
    fireEvent.change(container.querySelector('input[name="address.street"]'), { target: { value: '123 Main St' } });
    fireEvent.change(container.querySelector('input[name="address.city"]'), { target: { value: 'Madison' } });
    fireEvent.change(container.querySelector('input[name="address.county"]'), { target: { value: 'Dane' } });
    fireEvent.change(container.querySelector('input[name="address.state"]'), { target: { value: 'WI' } });
    fireEvent.change(container.querySelector('input[name="address.zip"]'), { target: { value: '53703' } });
    fireEvent.change(container.querySelector('input[name="address.phone_day"]'), { target: { value: '608-555-1234' } });

    await user.click(screen.getByRole('button', { name: /create veteran/i }));

    await waitFor(() => {
      const errorMessage = container.querySelector('.MuiFormHelperText-root.Mui-error');
      expect(errorMessage).toBeInTheDocument();
    });

    expect(mockCreateVeteran).not.toHaveBeenCalled();
  });

  test('blocks submit when first name is empty and shows a validation error', async () => {
    const user = userEvent.setup();
    const { container } = render(<VeteranCreateForm />);

    // Fill everything except first name
    fireEvent.change(container.querySelector('input[name="name.last"]'), { target: { value: 'Smith' } });
    fireEvent.change(container.querySelector('input[name="birth_date"]'), { target: { value: '1950-01-01' } });
    await selectMuiOption(user, container, 'service.branch', 'Army');
    await selectMuiOption(user, container, 'vet_type', 'Vietnam');
    fireEvent.change(container.querySelector('input[name="address.street"]'), { target: { value: '123 Main St' } });
    fireEvent.change(container.querySelector('input[name="address.city"]'), { target: { value: 'Madison' } });
    fireEvent.change(container.querySelector('input[name="address.county"]'), { target: { value: 'Dane' } });
    fireEvent.change(container.querySelector('input[name="address.state"]'), { target: { value: 'WI' } });
    fireEvent.change(container.querySelector('input[name="address.zip"]'), { target: { value: '53703' } });
    fireEvent.change(container.querySelector('input[name="address.phone_day"]'), { target: { value: '608-555-1234' } });

    await user.click(screen.getByRole('button', { name: /create veteran/i }));

    await waitFor(() => {
      const errorMessage = container.querySelector('.MuiFormHelperText-root.Mui-error');
      expect(errorMessage).toBeInTheDocument();
    });

    expect(mockCreateVeteran).not.toHaveBeenCalled();
  });

  test('shows an error toast and does not navigate when the API call fails', async () => {
    const user = userEvent.setup();
    mockCreateVeteran.mockRejectedValue(new Error('Network error occurred'));

    const { container } = render(<VeteranCreateForm />);
    await fillValidForm(user, container);

    await user.click(screen.getByRole('button', { name: /create veteran/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to create veteran: Network error occurred');
    });

    expect(mockPush).not.toHaveBeenCalled();
  });
});
