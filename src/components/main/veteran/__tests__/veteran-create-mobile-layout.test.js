import React from 'react';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { VeteranCreateForm } from '../veteran-create-form';
import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { expectStackedFullWidth, field } from '@/components/main/shared/__tests__/grid-size';
import { renderWithTheme, responsiveToken } from '@/test/theme-render';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({ api: { createVeteran: jest.fn() } }));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

function AddressCardHarness() {
  const { control } = useForm({
    defaultValues: { address: { street: '', city: '', state: '', zip: '' } },
  });
  return <AddressInformationCard control={control} errors={{}} />;
}

describe('Create Veteran mobile layout (#344)', () => {
  test('flattens the address section so it is not a card nested inside the create form', () => {
    const { container } = render(<VeteranCreateForm />);
    const street = container.querySelector('[name="address.street"]');
    const addressCard = street.closest('.MuiCard-root');

    expect(screen.getByText('Address Information')).toBeInTheDocument();
    expect(addressCard.parentElement.closest('.MuiCard-root')).toBeNull();
  });

  test('keeps AddressInformationCard a card for the screens that use it directly', () => {
    const { container } = render(<AddressCardHarness />);
    const card = container.querySelector('#address-section');
    expect(card).toHaveClass('MuiCard-root');
    expect(card.parentElement?.closest('.MuiCard-root')).toBeNull();
  });

  test('stacks birth date, gender, branch, and war era below sm', () => {
    const { container } = render(<VeteranCreateForm />);
    expectStackedFullWidth(field(container, 'birth_date'));
    expectStackedFullWidth(field(container, 'gender'));
    expectStackedFullWidth(field(container, 'service.branch'));
    expectStackedFullWidth(field(container, 'vet_type'));
  });

  test('gives Cancel and Create Veteran a 44px touch height on a phone and 40px from md up', () => {
    renderWithTheme(<VeteranCreateForm />);
    expect(responsiveToken(screen.getByRole('link', { name: 'Cancel' }), '--Button-minHeight')).toMatchObject({
      xs: '44px',
      md: '40px',
    });
    expect(responsiveToken(screen.getByRole('button', { name: 'Create Veteran' }), '--Button-minHeight')).toMatchObject({
      xs: '44px',
      md: '40px',
    });
  });
});
