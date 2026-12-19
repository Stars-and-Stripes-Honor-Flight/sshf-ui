import React from 'react';
import { screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightCard } from '@/components/main/flight/flight-card';
import { openCountColor } from '@/components/main/flight/flight-details-summary';
import { california, honorFlightBlue, redOrange } from '@/styles/theme/colors';
import { emotionCss, renderWithTheme } from '@/test/theme-render';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/main/flight/flight-export-menu', () => ({
  FlightExportMenu: () => null,
}));

const sampleFlight = {
  _id: 'flight-1',
  name: 'SSHF-May2026',
  completed: false,
  capacity: 80,
  flight_date: '2026-05-15',
};

describe('FlightCard', () => {
  test('outlines the card with a theme divider border and search-panel radius', () => {
    renderWithTheme(<FlightCard flight={sampleFlight} />);

    const card = screen.getByRole('heading', { level: 3, name: 'May2026' }).closest('.MuiCard-root');
    const cssText = emotionCss(card)
      .map((rule) => rule.text)
      .join('\n');
    expect(cssText).toMatch(/border:\s*1px solid/);
    expect(cssText).toMatch(/border-color:\s*var\(--mui-palette-divider\)/);
  });
});

const countedFlight = {
  _id: 'flight-fictional-active-99',
  name: 'SSHF-Honor2099',
  completed: false,
  capacity: 180,
  flight_date: '2099-03-06',
  veterans: 82,
  guardians: 74,
  crew: 8,
};

function seatCounts(flight) {
  const filled = flight.veterans + flight.guardians + flight.crew;
  const open = Math.max(0, flight.capacity - filled);
  return { filled, open };
}

function segmentWidthPercent(count, capacity, filled) {
  const denominator = Math.max(capacity, filled);
  if (!denominator || denominator <= 0) {
    return 0;
  }
  return (count / denominator) * 100;
}

function mountCard(flight) {
  renderWithTheme(<FlightCard flight={flight} />);
  return screen.getByRole('heading', { level: 3, name: 'Honor2099' }).closest('.MuiCard-root');
}

function seatBar(card, displayName) {
  return within(card).getByRole('progressbar', { name: new RegExp(displayName) });
}

function expectSeatBarContents(card, flight) {
  const { filled, open } = seatCounts(flight);
  expect(within(card).getByText('Seats')).toBeInTheDocument();
  expect(card).toHaveTextContent(`${filled} / ${flight.capacity} filled · ${open} open`);
  expect(within(card).getByText(`Vets ${flight.veterans}`)).toBeInTheDocument();
  expect(within(card).getByText(`Grds ${flight.guardians}`)).toBeInTheDocument();
  expect(within(card).getByText(`Crew ${flight.crew}`)).toBeInTheDocument();
  expect(within(card).queryByText(`Capacity ${flight.capacity}`)).not.toBeInTheDocument();

  const bar = seatBar(card, 'Honor2099');
  // Progressbar metrics use aria-valuenow, not form value.
  // eslint-disable-next-line jest-dom/prefer-to-have-value -- ARIA progressbar, not an input
  expect(bar).toHaveAttribute('aria-valuenow', String(filled));
  expect(bar).toHaveAttribute('aria-valuemin', '0');
  expect(bar).toHaveAttribute('aria-valuemax', String(flight.capacity));
  expect(bar).toHaveAttribute('aria-label', expect.stringContaining('Honor2099'));

  for (const [segment, count, color] of [
    ['veterans', flight.veterans, honorFlightBlue[500]],
    ['guardians', flight.guardians, redOrange[500]],
    ['crew', flight.crew, california[500]],
  ]) {
    const node = bar.querySelector(`[data-segment="${segment}"]`);
    expect(node).not.toBeNull();
    expect(node).toHaveStyle({ backgroundColor: color });
    const expectedWidth = segmentWidthPercent(count, flight.capacity, filled);
    expect(node).toHaveStyle({ width: `${expectedWidth}%` });
    expect(node.style.width || '').not.toMatch(/NaN/i);
  }

  const widths = ['veterans', 'guardians', 'crew'].map((segment) =>
    segmentWidthPercent(
      segment === 'veterans' ? flight.veterans : segment === 'guardians' ? flight.guardians : flight.crew,
      flight.capacity,
      filled
    )
  );
  expect(widths.reduce((sum, width) => sum + width, 0)).toBeLessThanOrEqual(100.0001);

  for (const label of [`Vets ${flight.veterans}`, `Grds ${flight.guardians}`, `Crew ${flight.crew}`]) {
    const legendItem = within(card).getByText(label).parentElement;
    expect(legendItem.querySelector('[aria-hidden="true"]')).not.toBeNull();
  }

  const openNode = within(card).getByText(`${open} open`);
  expect(openNode).toHaveStyle({ color: openCountColor(filled, flight.capacity, 'light') });
}

describe('FlightCard seat bar (#448)', () => {
  test('renders the combined Veterans / Guardians / Crew seat bar when counts are numbers', () => {
    const card = mountCard(countedFlight);
    expectSeatBarContents(card, countedFlight);
  });

  test('treats zero counts as present and shows an empty bar instead of the capacity fallback', () => {
    const emptyFlight = {
      ...countedFlight,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    const card = mountCard(emptyFlight);
    expectSeatBarContents(card, emptyFlight);
    expect(card).toHaveTextContent('0 / 180 filled · 180 open');
    const bar = seatBar(card, 'Honor2099');
    for (const segment of ['veterans', 'guardians', 'crew']) {
      expect(bar.querySelector(`[data-segment="${segment}"]`)).toHaveStyle({ width: '0%' });
    }
  });

  test('shows over-capacity fill with error open-count styling and unclipped crew', () => {
    const overCapacityFlight = {
      ...countedFlight,
      veterans: 90,
      guardians: 80,
      crew: 20,
    };
    const card = mountCard(overCapacityFlight);
    expectSeatBarContents(card, overCapacityFlight);
    expect(card).toHaveTextContent('190 / 180 filled · 0 open');
    expect(within(card).getByText('0 open')).toHaveStyle({
      color: openCountColor(190, 180, 'light'),
    });
  });

  test('does not produce NaN segment widths when capacity and filled are both zero', () => {
    const zeroFlight = {
      ...countedFlight,
      capacity: 0,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    const card = mountCard(zeroFlight);
    expect(card).toHaveTextContent('0 / 0 filled · 0 open');
    const bar = seatBar(card, 'Honor2099');
    for (const segment of ['veterans', 'guardians', 'crew']) {
      const node = bar.querySelector(`[data-segment="${segment}"]`);
      expect(node).toHaveStyle({ width: '0%' });
      expect(`${node.style.width} ${node.getAttribute('style') || ''}`).not.toMatch(/NaN/i);
    }
  });

  test.each([
    ['undefined counts', { veterans: undefined, guardians: undefined, crew: undefined }],
    ['null counts', { veterans: null, guardians: null, crew: null }],
    ['non-numeric counts', { veterans: '82', guardians: '74', crew: '8' }],
    ['a missing crew count', { veterans: 82, guardians: 74, crew: undefined }],
  ])('falls back to Capacity when %s', (_label, counts) => {
    const card = mountCard({ ...countedFlight, ...counts });
    expect(within(card).getByText('Capacity 180')).toBeInTheDocument();
    expect(within(card).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(card).queryByText('Seats')).not.toBeInTheDocument();
  });
});