/**
 * Issue #323 — Create Flight belongs in the flights list header and follows
 * flights:manage.
 */
import React from 'react';
import { screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { PERMISSIONS } from '@/lib/auth/permissions';

import { renderWithUser } from '@/test/render-with-user';

import FlightsSearchPage from '../page';

let permissions = [];

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: { permissions, hasAccess: true },
  }),
}));

jest.mock('@/components/main/flight/flights-list-view', () => ({
  FlightsListView: () => <div>Fictional flight list</div>,
}));

describe('flights list create action (#323)', () => {
  test('shows Create Flight for flights:manage and hides it otherwise', () => {
    permissions = [PERMISSIONS.RECORDS_READ, PERMISSIONS.FLIGHTS_MANAGE];
    const { unmount } = renderWithUser(<FlightsSearchPage />, { permissions });

    expect(screen.getByRole('link', { name: 'Create Flight' })).toHaveAttribute('href', '/flights/create');
    unmount();

    permissions = [PERMISSIONS.RECORDS_READ];
    renderWithUser(<FlightsSearchPage />, { permissions });

    expect(screen.queryByRole('link', { name: 'Create Flight' })).not.toBeInTheDocument();
  });
});
