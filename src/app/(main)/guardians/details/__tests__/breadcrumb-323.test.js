/**
 * Issue #323 — a guardian detail page shows a breadcrumb back to
 * Veterans & Guardians. Fixture person is fictional (Patricia Novak).
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import GuardianDetailsPage from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: () => 'guardian-patricia-novak' }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/guardians/details',
}));

jest.mock('@/lib/api', () => ({
  api: {
    getGuardian: jest.fn().mockResolvedValue({
      _id: 'guardian-patricia-novak',
      _rev: '1-fictional',
      type: 'Guardian',
      name: { first: 'Patricia', last: 'Novak' },
      address: { city: 'Waukesha', state: 'WI' },
    }),
  },
}));

jest.mock('@/components/main/guardian/guardian-edit-form', () => ({
  GuardianEditForm: () => <div>Guardian form</div>,
}));

describe('guardian detail breadcrumb (#323)', () => {
  test('shows Veterans & Guardians / Patricia Novak with a link back to search', async () => {
    render(<GuardianDetailsPage />);

    const crumb = await screen.findByRole('navigation', { name: 'Breadcrumb' });
    expect(crumb).toHaveTextContent('Veterans & Guardians');
    expect(crumb).toHaveTextContent('Patricia Novak');
    expect(screen.getByRole('link', { name: 'Veterans & Guardians' })).toHaveAttribute('href', '/search');
  });
});
