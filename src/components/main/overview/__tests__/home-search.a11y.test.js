import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import '@testing-library/jest-dom';

import { catalogFixture, interpretResultFixture, structuredResultsFixture } from '@/test/home-search-fixtures';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { HomeSearch } from '../home-search';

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

const mockCan = jest.fn();

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

describe('HomeSearch accessibility', () => {
  beforeEach(() => {
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockResolvedValue(catalogFixture());
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture());
  });

  test('search section has no detectable accessibility violations with results', async () => {
    const user = userEvent.setup();
    const { container } = render(<HomeSearch />);

    const initial = await axe(container);
    expect(initial).toHaveNoViolations();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('link', { name: /Alex Example/ });

    const withResults = await axe(container);
    expect(withResults).toHaveNoViolations();
  });

  test('Ask AI mode with explanation, dropped warning, and chips has no detectable accessibility violations', async () => {
    const user = userEvent.setup();
    api.getSearchCatalog.mockResolvedValue(catalogFixture({ features: { interpret: true } }));
    api.postInterpretSearch.mockResolvedValue(
      interpretResultFixture({
        dropped: [{ clause: 'tall', reason: 'No height field exists in catalog' }],
      })
    );

    const { container } = render(<HomeSearch />);

    const group = await screen.findByRole('group', { name: /search mode/i });
    await user.click(within(group).getByRole('button', { name: 'Ask AI' }));

    const form = screen.getByRole('search');
    await user.type(within(form).getByRole('textbox'), 'tall veterans from Sample City');
    await user.click(within(form).getByRole('button', { name: /ask ai/i }));

    await screen.findByText(/No height field exists in catalog/);
    const withAskResults = await axe(container);
    expect(withAskResults).toHaveNoViolations();
  });
});