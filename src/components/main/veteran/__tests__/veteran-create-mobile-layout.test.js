import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { VeteranCreateForm } from '../veteran-create-form';
import { expectStackedFullWidth, field } from '@/components/main/shared/__tests__/grid-size';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({ api: { createVeteran: jest.fn() } }));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

describe('Create Veteran mobile layout (#344)', () => {
  test('flattens the address section so it is not a card nested inside the form card', () => {
    const { container } = render(<VeteranCreateForm />);
    const street = container.querySelector('[name="address.street"]');
    const addressCard = street.closest('.MuiCard-root');

    expect(screen.getByText('Address Information')).toBeInTheDocument();
    expect(addressCard.parentElement.closest('.MuiCard-root')).toBeNull();

    expectStackedFullWidth(field(container, 'birth_date'));
    expectStackedFullWidth(field(container, 'gender'));
    expectStackedFullWidth(field(container, 'service.branch'));
    expectStackedFullWidth(field(container, 'vet_type'));

    expect(getComputedStyle(screen.getByRole('link', { name: 'Cancel' })).minHeight).toBe('44px');
    expect(getComputedStyle(screen.getByRole('button', { name: 'Create Veteran' })).minHeight).toBe('44px');
  });
});
