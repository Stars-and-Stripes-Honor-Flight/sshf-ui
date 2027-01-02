import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { findViewAll } from '@/test/find-view-all';
import { findVisibleText } from '@/test/find-visible-text';
import { DESKTOP_VIEWPORT_WIDTH, MOBILE_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import {
  WINGMAN_QUESTION,
  wingmanCatalog,
  wingmanInterpretResult,
  wingmanLaterVeteranRow,
  wingmanMixedRows,
  wingmanStructuredResults,
} from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { writeLastHomeSearch } from '@/lib/home-search-last-search';
import { structuredSearchPayload } from '@/lib/home-search-parse';
import { HomeSearch } from '@/components/main/overview/home-search';
import { WingmanButton } from '@/components/main/wingman/wingman-button';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';
import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';

const mockPush = jest.fn();
const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  usePathname: () => '/',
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

jest.mock('@/lib/query-storage', () => ({
  saveLastQuery: jest.fn(),
}));

jest.mock('@/lib/home-search-last-search', () => {
  const actual = jest.requireActual('@/lib/home-search-last-search');
  return {
    ...actual,
    writeLastHomeSearch: jest.fn(actual.writeLastHomeSearch),
  };
});

function expectedHomeSearchBody() {
  const structured = wingmanInterpretResult().structured;
  const normalized = structuredSearchPayload({
    types: structured.types,
    text: structured.text,
    conditions: structured.conditions,
  });
  if (!normalized.ok) {
    throw new Error('Fixture structured payload should be valid');
  }
  return normalized.body;
}

function renderWingman() {
  return (
    <WingmanProvider>
      <WingmanButton />
      <WingmanDrawer />
    </WingmanProvider>
  );
}

async function askWingman(user) {
  await user.click(await screen.findByRole('button', { name: 'Wingman' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
    target: { value: WINGMAN_QUESTION },
  });
  await user.click(screen.getByRole('button', { name: 'Send' }));
  await screen.findByRole('link', { name: /Casey Quinn/ });
}

async function clickViewAll(user) {
  await user.click(await findViewAll(/View all( \d+)? in Search/));
}

async function askAndViewAll(user) {
  await askWingman(user);
  await clickViewAll(user);
}

describe('Wingman View all in Search handoff to Home', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    mockPush.mockClear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    localStorage.clear();
    sessionStorage.clear();
    writeLastHomeSearch.mockClear();
    api.getSearchCatalog.mockReset();
    api.postInterpretSearch.mockReset();
    api.postStructuredSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.postInterpretSearch.mockResolvedValue(wingmanInterpretResult());
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults({ rows: wingmanMixedRows() }));
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
  });

  afterEach(() => {
    restoreViewport?.();
  });

  test('saving from Wingman then mounting Home re-runs the same structured search and shows the records', async () => {
    render(renderWingman());
    await askAndViewAll(user);

    api.postStructuredSearch.mockClear();
    render(<HomeSearch />);

    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith(expectedHomeSearchBody());
    });
    const home = await screen.findByRole('region', { name: /record search/i });
    expect(await within(home).findByRole('link', { name: /Casey Quinn/ })).toBeInTheDocument();
    expect(within(screen.getByRole('search')).getByRole('textbox')).toBeInTheDocument();
  });

  test('keeps the Wingman question and answer after View all on desktop', async () => {
    render(renderWingman());
    await askAndViewAll(user);

    const panel = screen.getByRole('complementary', { name: 'Wingman assistant' });
    expect(within(panel).getByText(WINGMAN_QUESTION)).toBeInTheDocument();
    await findVisibleText(wingmanInterpretResult().explanation, within(panel));
  });

  test('keeps the Wingman question and answer after reopening the drawer on mobile', async () => {
    restoreViewport();
    restoreViewport = mockViewport(MOBILE_VIEWPORT_WIDTH);

    render(renderWingman());
    await askAndViewAll(user);

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Wingman' }));
    const dialog = await screen.findByRole('dialog', { name: 'Wingman assistant' });
    expect(within(dialog).getByText(WINGMAN_QUESTION)).toBeInTheDocument();
    await findVisibleText(wingmanInterpretResult().explanation, within(dialog));
  });

  test('saving from Wingman re-runs Home search when Home is already mounted beside the drawer', async () => {
    render(
      <>
        <HomeSearch />
        {renderWingman()}
      </>
    );

    const home = await screen.findByRole('region', { name: 'Record search' });
    await askWingman(user);

    api.postInterpretSearch.mockClear();
    api.postStructuredSearch.mockClear();
    writeLastHomeSearch.mockClear();
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults({ rows: [wingmanLaterVeteranRow()] }));

    await clickViewAll(user);

    expect(writeLastHomeSearch).toHaveBeenCalled();
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith(expectedHomeSearchBody());
    });
    expect(await within(home).findByRole('link', { name: /Jordan Hale/ })).toBeInTheDocument();
    expect(within(home).queryByRole('link', { name: /Casey Quinn/ })).not.toBeInTheDocument();
  });
});
