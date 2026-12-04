/**
 * Issue #323 — a veteran detail page shows a breadcrumb back to
 * Veterans & Guardians. Fixture person is fictional (Robert Miller).
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import VeteranDetailsPage from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: () => 'veteran-robert-miller' }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/veterans/details',
}));

jest.mock('@/lib/api', () => ({
  api: {
    getVeteran: jest.fn().mockResolvedValue({
      _id: 'veteran-robert-miller',
      _rev: '1-fictional',
      type: 'Veteran',
      name: { first: 'Robert', last: 'Miller' },
      address: { city: 'Waukesha', state: 'WI' },
    }),
  },
}));

jest.mock('@/components/main/veteran/veteran-edit-form', () => ({
  VeteranEditForm: () => <div>Veteran form</div>,
}));

describe('veteran detail breadcrumb (#323)', () => {
  test('shows Veterans & Guardians / Robert Miller with a link back to search', async () => {
    render(<VeteranDetailsPage />);

    const crumb = await screen.findByRole('navigation', { name: 'Breadcrumb' });
    expect(crumb).toHaveTextContent('Veterans & Guardians');
    expect(crumb).toHaveTextContent('Robert Miller');

    const back = screen.getByRole('link', { name: 'Veterans & Guardians' });
    expect(back).toHaveAttribute('href', '/search');

    await waitFor(() => {
      expect(screen.getByText('Veteran form')).toBeInTheDocument();
    });
  });
});
