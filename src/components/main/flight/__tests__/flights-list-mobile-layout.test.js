import React from 'react';
import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightsListView } from '../flights-list-view';
import { cssToken, renderWithTheme } from '@/test/theme-render';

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

    expect(chip.parentElement).toHaveStyle({ flexWrap: 'nowrap', overflowX: 'auto' });
    expect(chip).toHaveStyle({ flexShrink: 0 });
    expect(label).toHaveStyle({ overflow: 'visible', textOverflow: 'clip' });
  });

  test('clamps a long flight name to two lines so cards in the list stay the same height', () => {
    renderList();
    const title = screen.getByRole('heading', { name: /Very Long Mission Name 2099/ });
    expect(title).toHaveStyle({
      WebkitLineClamp: '2',
      overflow: 'hidden',
      display: '-webkit-box',
    });
  });

  test('makes the flight download icon button a 44px touch target', () => {
    renderList();
    const download = screen.getAllByRole('button', { name: 'Export flight data' })[0];
    expect(cssToken(download, '--IconButton-size')).toBe('44px');
  });

  test('keeps the card list in one column without widening the page', () => {
    renderList();
    const card = screen.getByRole('heading', { name: /Very Long Mission Name 2099/ }).closest('.MuiCard-root');
    const grid = card.parentElement;
    const css = emotionCss(grid);
    const baseColumnRules = css
      .split('\n')
      .filter((line) => line.startsWith('.') && line.includes('grid-template-columns'));
    expect(baseColumnRules).toEqual([expect.stringMatching(/grid-template-columns:\s*1fr;/)]);
    expect(grid).toHaveStyle({ minWidth: '0px', overflowX: 'hidden' });
  });
});

function emotionCss(element) {
  const classes = [...element.classList];
  const chunks = [];
  const visit = (rule) => {
    if (rule.cssRules) {
      [...rule.cssRules].forEach(visit);
    }
    const text = rule.cssText || '';
    if (classes.some((cls) => text.includes(`.${cls}`))) {
      chunks.push(text);
    }
  };
  for (const sheet of [...document.styleSheets]) {
    let rules;
    try {
      rules = [...sheet.cssRules];
    } catch {
      continue;
    }
    rules.forEach(visit);
  }
  return chunks.join('\n');
}
