/**
 * Issue #323 — New Veteran and New Guardian belong in the search page header,
 * not the sidebar. Buttons follow records:write. Names are fictional only
 * in the sense that this page has no person rows.
 */
import React from 'react';
import { screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { PERMISSIONS } from '@/lib/auth/permissions';

import { renderWithUser } from '@/test/render-with-user';

import SearchPage from '../page';

let permissions = [];

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({
    user: { permissions, hasAccess: true },
  }),
}));

jest.mock('@/components/main/search/search-page-view', () => ({
  SearchPageView: () => <div>Fictional search results</div>,
}));

describe('search page create actions (#323)', () => {
  test('shows New Veteran and New Guardian for records:write and hides them otherwise', () => {
    permissions = [PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE];
    const { unmount } = renderWithUser(<SearchPage />, { permissions });

    expect(screen.getByRole('link', { name: '+ New Veteran' })).toHaveAttribute('href', '/veterans/create');
    expect(screen.getByRole('link', { name: '+ New Guardian' })).toHaveAttribute('href', '/guardians/create');
    unmount();

    permissions = [PERMISSIONS.RECORDS_READ];
    renderWithUser(<SearchPage />, { permissions });

    expect(screen.queryByRole('link', { name: '+ New Veteran' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '+ New Guardian' })).not.toBeInTheDocument();
  });
});
