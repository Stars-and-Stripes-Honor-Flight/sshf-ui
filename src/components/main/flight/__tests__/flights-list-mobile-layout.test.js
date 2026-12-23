import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { FlightsListView } from '../flights-list-view';
import { UserContext } from '@/contexts/auth/user-context';
import { emotionCss, renderWithTheme, rerenderWithTheme, responsiveToken } from '@/test/theme-render';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
    toString: () => urlParams.toString(),
  }),
}));

let urlParams = new URLSearchParams();
let rerenderFlightsList;

function syncUrlParamsFromReplace(url) {
  const raw = String(url);
  if (raw === '/search-flights') {
    urlParams = new URLSearchParams();
    return;
  }
  if (raw.startsWith('?')) {
    urlParams = new URLSearchParams(raw.slice(1));
  }
}

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(),
  refreshFlights: jest.fn(),
  refreshFlightsIfStale: jest.fn(),
  formatFlightNameForDisplay: (flightName) => {
    if (!flightName) return '';
    return String(flightName).replace(/^SSHF-/i, '');
  },
}));

const { getFlightsSorted } = jest.requireMock('@/lib/flights');

const longName = 'SSHF-Spring Honor Flight With A Very Long Mission Name 2099';

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function renderList() {
  getFlightsSorted.mockReturnValue([
    {
      _id: 'flight-fictional-1',
      name: longName,
      flight_date: '2099-04-12',
      capacity: 24,
      completed: false,
    },
    {
      _id: 'flight-fictional-2',
      name: 'SSHF-Autumn2099',
      flight_date: '2099-09-01',
      capacity: 12,
      completed: true,
    },
  ]);
  function tree() {
    return (
      <UserContext.Provider
        value={{
          user: { id: 'user-1', permissions: [] },
          error: null,
          isLoading: false,
          flightsLoading: false,
          flights: getFlightsSorted(),
          checkSession: async () => {},
        }}
      >
        <FlightsListView />
      </UserContext.Provider>
    );
  }
  const view = renderWithTheme(tree());
  rerenderFlightsList = () => rerenderWithTheme(view, tree());
  return view;
}

describe('Flights list at 390px (#344)', () => {
  beforeEach(() => {
    installMatchMedia(true);
    localStorage.clear();
    urlParams = new URLSearchParams();
    mockSearchParamsGet.mockImplementation((key) => urlParams.get(key));
    mockReplace.mockImplementation((url) => {
      syncUrlParamsFromReplace(url);
      const query = urlParams.toString();
      window.history.pushState({}, '', query ? `/search-flights?${query}` : '/search-flights');
    });
    window.history.pushState({}, '', '/search-flights');
  });

  test('shows completed past flights on the Past tab with a readable badge', async () => {
    const user = userEvent.setup();
    renderList();
    await user.click(screen.getByRole('button', { name: /Past \(1\)/ }));
    rerenderFlightsList?.();
    const row = screen.getByText('Autumn2099').closest('[role="button"]');
    expect(within(row).getByText('Completed')).toBeInTheDocument();
  });

  test('keeps the status filter control readable on a narrow screen', () => {
    renderList();
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveTextContent(/Active/);
  });

  test('clamps a long flight name to two lines so cards in the list stay the same height', () => {
    renderList();
    const title = screen.getByRole('heading', { name: /Very Long Mission Name 2099/ });
    const css = emotionCss(title).map((rule) => rule.text).join('\n');
    expect(css).toMatch(/display:\s*-webkit-box/);
    expect(css).toMatch(/-webkit-line-clamp:\s*2\b/);
    expect(css).toMatch(/-webkit-box-orient:\s*vertical/);
    expect(css).toMatch(/overflow:\s*hidden/);
  });

  test('makes the flight download icon button a 44px touch target on a phone and 40px from md up', () => {
    renderList();
    const download = screen.getAllByRole('button', { name: 'Export flight data' })[0];
    const size = responsiveToken(download, '--IconButton-size');
    expect(size.xs).toBe('44px');
    expect(size.md).toBe('40px');
  });

  test('keeps the card list in one column on a phone and at least three columns from md up', () => {
    renderList();
    const card = screen.getByRole('heading', { name: /Very Long Mission Name 2099/ }).closest('.MuiCard-root');
    const grid = card.parentElement;
    const columnRules = emotionCss(grid).filter((rule) => rule.text.includes('grid-template-columns'));
    const phone = columnRuleAt(columnRules, 'min-width:0px');
    const desktop = columnRuleAt(columnRules, 'min-width:900px');

    expect(phone?.text).toMatch(/grid-template-columns:\s*1fr\s*[;}]/);
    expect(desktop?.text).toMatch(/repeat\(\s*(?:[3-9]|\d{2,})\s*,/);
    expect(grid).toHaveStyle({ minWidth: '0px', overflowX: 'hidden' });
  });
});

function columnRuleAt(rules, mediaIncludes) {
  const wrapped = rules.filter((rule) => rule.media && rule.media.replace(/\s/g, '').includes(mediaIncludes));
  if (wrapped.length > 0) {
    return wrapped[wrapped.length - 1];
  }
  if (mediaIncludes === 'min-width:0px') {
    const unwrapped = rules.filter((rule) => !rule.media);
    return unwrapped[unwrapped.length - 1];
  }
  return undefined;
}
