import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';
import {
  APPAREL_JACKET_SIZE_VALUES,
  APPAREL_SHIRT_SIZE_FORM_ORDER,
  getApparelJacketSizeLabel,
  getApparelShirtSizeLabel,
} from '@/constants/apparel-size-options';
import { AdditionalDetailsSection } from '../additional-details-section';

// Mock dependencies
jest.mock('@/components/main/shared/form-section-header', () => ({
  FormSectionHeader: ({ title, icon: Icon }) => (
    <div data-testid="form-section-header">
      {title}
      {Icon && <Icon data-testid="header-icon" />}
    </div>
  )
}));

jest.mock('@/components/main/shared/form-text-field', () => ({
  FormTextField: ({ label, name, control }) => (
    <div data-testid={`form-text-field-${name}`}>
      <label>{label}</label>
      <input name={name} />
    </div>
  )
}));

describe('AdditionalDetailsSection', () => {
  const TestWrapper = ({ children, defaultValues = {} }) => {
    const { control } = useForm({ defaultValues });
    return <>{React.cloneElement(children, { control })}</>;
  };

  test('renders additional details section with all cards', () => {
    render(
      <TestWrapper defaultValues={{ shirt: { size: '' }, apparel: { item: '', jacket_size: '', shirt_size: '', delivery: '' } }}>
        <AdditionalDetailsSection errors={{}} />
      </TestWrapper>
    );

    expect(screen.getByText('Additional Details')).toBeInTheDocument();
    expect(screen.getByText('Apparel Information')).toBeInTheDocument();
    // Metadata might be rendered differently, check for the form fields instead
    expect(screen.getByTestId('form-text-field-metadata.created_at')).toBeInTheDocument();
  });

  test('renders apparel fields in the same order as the veteran form', () => {
    const { container } = render(
      <TestWrapper defaultValues={{ apparel: { item: '', jacket_size: '', shirt_size: '', date: '', delivery: '', by: '', notes: '' } }}>
        <AdditionalDetailsSection errors={{}} />
      </TestWrapper>
    );

    const apparelFields = [...container.querySelectorAll('[name^="apparel."]')].map((el) => el.getAttribute('name'));
    expect(apparelFields).toEqual([
      'apparel.item',
      'apparel.jacket_size',
      'apparel.shirt_size',
      'apparel.date',
      'apparel.delivery',
      'apparel.by',
      'apparel.notes',
    ]);
    expect(screen.getByText('Apparel Item')).toBeInTheDocument();
    expect(screen.queryByText('Apparel Items')).not.toBeInTheDocument();
  });

  test('renders apparel information fields', () => {
    const { container } = render(
      <TestWrapper defaultValues={{ shirt: { size: 'M' }, apparel: { item: '', jacket_size: 'M', shirt_size: 'M', delivery: '' } }}>
        <AdditionalDetailsSection errors={{}} />
      </TestWrapper>
    );

    expect(container.querySelector('input[name="apparel.jacket_size"]') || container.querySelector('select[name="apparel.jacket_size"]')).toBeInTheDocument();
    expect(container.querySelector('input[name="apparel.shirt_size"]') || container.querySelector('select[name="apparel.shirt_size"]')).toBeInTheDocument();
  });

  test('does not render the application shirt size field', () => {
    const { container } = render(
      <TestWrapper defaultValues={{ shirt: { size: 'M' }, apparel: { item: '', jacket_size: '', shirt_size: '', delivery: '' } }}>
        <AdditionalDetailsSection errors={{}} />
      </TestWrapper>
    );

    expect(container.querySelector('[name="shirt.size"]')).not.toBeInTheDocument();
    expect(screen.queryByText('Application Shirt Size')).not.toBeInTheDocument();
    expect(screen.queryByText('Shirt Size')).not.toBeInTheDocument();
  });

  test('renders metadata fields using FormTextField', () => {
    render(
      <TestWrapper defaultValues={{ metadata: { created_at: '2024-01-01', created_by: 'admin', updated_at: '2024-01-02', updated_by: 'admin' } }}>
        <AdditionalDetailsSection errors={{}} />
      </TestWrapper>
    );

    expect(screen.getByTestId('form-text-field-metadata.created_at')).toBeInTheDocument();
    expect(screen.getByTestId('form-text-field-metadata.created_by')).toBeInTheDocument();
    expect(screen.getByTestId('form-text-field-metadata.updated_at')).toBeInTheDocument();
    expect(screen.getByTestId('form-text-field-metadata.updated_by')).toBeInTheDocument();
  });

  test('displays error messages for apparel fields', () => {
    const errors = {
      apparel: {
        jacket_size: { message: 'Jacket size is required' },
        shirt_size: { message: 'Apparel shirt size is required' }
      }
    };

    render(
      <TestWrapper defaultValues={{ apparel: { item: '', jacket_size: '', shirt_size: '', delivery: '' } }}>
        <AdditionalDetailsSection errors={errors} />
      </TestWrapper>
    );

    expect(screen.getByText('Jacket size is required')).toBeInTheDocument();
    expect(screen.getByText('Apparel shirt size is required')).toBeInTheDocument();
  });

  test('jacket and shirt sizes use the shared apparel options', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper defaultValues={{ apparel: { item: '', jacket_size: '', shirt_size: '', delivery: '' } }}>
        <AdditionalDetailsSection errors={{}} />
      </TestWrapper>
    );

    fireEvent.mouseDown(document.getElementById('mui-component-select-apparel.jacket_size'));
    for (const size of APPAREL_JACKET_SIZE_VALUES) {
      expect(screen.getByRole('option', { name: getApparelJacketSizeLabel(size) })).toBeInTheDocument();
    }

    await user.keyboard('{Escape}');
    fireEvent.mouseDown(document.getElementById('mui-component-select-apparel.shirt_size'));
    expect(screen.getByRole('option', { name: getApparelShirtSizeLabel(APPAREL_SHIRT_SIZE_FORM_ORDER[0]) })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'WX-Small' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'W5X-Large' })).toBeInTheDocument();
  });
});

