import React from 'react';
import { screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightPastRow } from '@/components/main/flight/flight-past-row';
import { openCountColor } from '@/components/main/flight/flight-details-summary';
import { california, honorFlightBlue, redOrange } from '@/styles/theme/colors';
import { renderWithTheme } from '@/test/theme-render';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const countedPastFlight = {
  _id: 'flight-fictional-past-98',
  name: 'SSHF-Autumn2098',
  completed: true,
  capacity: 180,
  flight_date: '2098-10-01',
  veterans: 86,
  guardians: 78,
  crew: 9,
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

function mountRow(flight) {
  renderWithTheme(<FlightPastRow flight={flight} />);
  return screen.getByText('Autumn2098').closest('[role="button"]');
}

function expectSeatBarContents(row, flight) {
  const { filled, open } = seatCounts(flight);
  expect(within(row).getByText('Seats')).toBeInTheDocument();
  expect(row).toHaveTextContent(`${filled} / ${flight.capacity} filled · ${open} open`);
  expect(within(row).getByText(`Vets ${flight.veterans}`)).toBeInTheDocument();
  expect(within(row).getByText(`Grds ${flight.guardians}`)).toBeInTheDocument();
  expect(within(row).getByText(`Crew ${flight.crew}`)).toBeInTheDocument();
  expect(row).not.toHaveTextContent(`Capacity ${flight.capacity}`);

  const bar = within(row).getByRole('progressbar', { name: /Autumn2098/ });
  // Progressbar metrics use aria-valuenow, not form value.
  // eslint-disable-next-line jest-dom/prefer-to-have-value -- ARIA progressbar, not an input
  expect(bar).toHaveAttribute('aria-valuenow', String(filled));
  expect(bar).toHaveAttribute('aria-valuemin', '0');
  expect(bar).toHaveAttribute('aria-valuemax', String(flight.capacity));
  expect(bar).toHaveAttribute('aria-label', expect.stringContaining('Autumn2098'));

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
    const legendItem = within(row).getByText(label).parentElement;
    expect(legendItem.querySelector('[aria-hidden="true"]')).not.toBeNull();
  }

  expect(within(row).getByText(`${open} open`)).toHaveStyle({
    color: openCountColor(filled, flight.capacity, 'light'),
  });
}

describe('FlightPastRow seat bar (#448)', () => {
  test('renders the combined seat bar and drops Capacity from the subtitle when counts are present', () => {
    const row = mountRow(countedPastFlight);
    expectSeatBarContents(row, countedPastFlight);
  });

  test('treats zero counts as present on a past row', () => {
    const emptyFlight = {
      ...countedPastFlight,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    const row = mountRow(emptyFlight);
    expectSeatBarContents(row, emptyFlight);
    expect(row).toHaveTextContent('0 / 180 filled · 180 open');
  });

  test('shows over-capacity fill with error open-count styling on a past row', () => {
    const overCapacityFlight = {
      ...countedPastFlight,
      veterans: 90,
      guardians: 80,
      crew: 20,
    };
    const row = mountRow(overCapacityFlight);
    expectSeatBarContents(row, overCapacityFlight);
    expect(row).toHaveTextContent('190 / 180 filled · 0 open');
    expect(within(row).getByText('0 open')).toHaveStyle({
      color: openCountColor(190, 180, 'light'),
    });
  });

  test('does not produce NaN segment widths when capacity and filled are both zero', () => {
    const zeroFlight = {
      ...countedPastFlight,
      capacity: 0,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    const row = mountRow(zeroFlight);
    const bar = within(row).getByRole('progressbar', { name: /Autumn2098/ });
    for (const segment of ['veterans', 'guardians', 'crew']) {
      const node = bar.querySelector(`[data-segment="${segment}"]`);
      expect(node).toHaveStyle({ width: '0%' });
      expect(`${node.style.width} ${node.getAttribute('style') || ''}`).not.toMatch(/NaN/i);
    }
  });

  test.each([
    ['undefined counts', { veterans: undefined, guardians: undefined, crew: undefined }],
    ['null counts', { veterans: null, guardians: null, crew: null }],
    ['non-numeric counts', { veterans: '86', guardians: '78', crew: '9' }],
  ])('falls back to Capacity in the subtitle when %s', (_label, counts) => {
    const row = mountRow({ ...countedPastFlight, ...counts });
    expect(row).toHaveTextContent('Capacity 180');
    expect(within(row).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(row).queryByText('Seats')).not.toBeInTheDocument();
  });
});
