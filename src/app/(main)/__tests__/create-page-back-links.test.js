import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import FlightCreatePage from '../flights/create/page';
import GuardianCreatePage from '../guardians/create/page';
import VeteranCreatePage from '../veterans/create/page';

jest.mock('@/components/main/flight/flight-create-form', () => ({
  FlightCreateForm: () => <div>flight form</div>,
}));

jest.mock('@/components/main/guardian/guardian-create-form', () => ({
  GuardianCreateForm: () => <div>guardian form</div>,
}));

jest.mock('@/components/main/veteran/veteran-create-form', () => ({
  VeteranCreateForm: () => <div>veteran form</div>,
}));

describe('create page back links', () => {
  test('flight create links back to search flights', () => {
    render(<FlightCreatePage />);

    expect(screen.getByRole('link', { name: 'Flights' })).toHaveAttribute('href', '/search-flights');
  });

  test('veteran create links back to veterans', () => {
    render(<VeteranCreatePage />);

    expect(screen.getByRole('link', { name: 'Veterans' })).toHaveAttribute('href', '/veterans');
  });

  test('guardian create links back to guardians', () => {
    render(<GuardianCreatePage />);

    expect(screen.getByRole('link', { name: 'Guardians' })).toHaveAttribute('href', '/guardians');
  });
});
