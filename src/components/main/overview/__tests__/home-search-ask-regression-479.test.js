/**
 * Home Ask AI must keep working after interpret/search is extracted to
 * useInterpretedSearch. This file does not change the existing Ask AI suite.
 */
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { catalogFixture, interpretResultFixture, structuredResultsFixture } from '@/test/home-search-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { buildInterpretRequest } from '@/lib/home-search-interpret';
import { HomeSearch } from '@/components/main/overview/home-search';

const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

function searchBox() {
  return within(screen.getByRole('search')).getByRole('textbox');
}

describe('Home Search Ask AI regression for Wingman extraction (#479)', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
    sessionStorage.clear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.postStructuredSearch.mockReset();
    api.postInterpretSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(catalogFixture({ features: { interpret: true } }));
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture());
    api.postInterpretSearch.mockResolvedValue(interpretResultFixture());
  });

  test('Ask AI still interprets, auto-runs structured search, and shows the explanation and result link', async () => {
    render(<HomeSearch />);

    await screen.findByRole('group', { name: /search mode/i });
    await user.click(
      within(screen.getByRole('group', { name: /search mode/i })).getByRole('button', { name: 'Ask AI' })
    );

    fireEvent.change(searchBox(), { target: { value: 'veterans from Sample City on F23' } });
    await user.click(within(screen.getByRole('search')).getByRole('button', { name: /ask ai/i }));

    await waitFor(() => {
      expect(api.postInterpretSearch).toHaveBeenCalledWith(buildInterpretRequest('veterans from Sample City on F23'));
    });
    expect(await screen.findByText(interpretResultFixture().explanation)).toBeInTheDocument();
    await waitFor(() => expect(api.postStructuredSearch).toHaveBeenCalled());
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
  });
});
