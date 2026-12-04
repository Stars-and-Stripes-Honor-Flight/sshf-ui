import React from 'react';
import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightsListView } from '../flights-list-view';
import { emotionCss, renderWithTheme, responsiveToken } from '@/test/theme-render';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(),
  refreshFlights: jest.fn(),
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
      completed: true,
    },
    {
      _id: 'flight-fictional-2',
      name: 'SSHF-Autumn2099',
      flight_date: '2099-09-01',
      capacity: 12,
      completed: false,
    },
  ]);
  return renderWithTheme(<FlightsListView />);
}

describe('Flights list at 390px (#344)', () => {
  beforeEach(() => {
    installMatchMedia(true);
    localStorage.clear();
  });

  test('keeps the Completed status badge on one line without an ellipsis', () => {
    renderList();
    const card = screen.getByRole('heading', { name: /Very Long Mission Name 2099/ }).closest('.MuiCard-root');
    const badge = within(card).getByText('Completed').closest('.MuiChip-root');
    const label = within(badge).getByText('Completed');

    expect(badge).toHaveStyle({ flexShrink: 0 });
    expect(label).toHaveStyle({ overflow: 'visible', textOverflow: 'clip', whiteSpace: 'nowrap' });
  });

  test('gives the Completed filter chip enough room to show its full label', () => {
    renderList();
    const chip = screen.getByRole('button', { name: 'Completed' });
    const label = within(chip).getByText('Completed');

    expect(chip).toHaveStyle({ flexShrink: 0 });
    expect(label).toHaveStyle({ overflow: 'visible', textOverflow: 'clip' });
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
