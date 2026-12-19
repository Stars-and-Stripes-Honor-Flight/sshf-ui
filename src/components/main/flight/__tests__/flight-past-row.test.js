import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import '@testing-library/jest-dom';

import { FlightPastRow } from '@/components/main/flight/flight-past-row';
import { chateauGreen } from '@/styles/theme/colors';
import { createTheme } from '@/styles/theme/create-theme';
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

const darkTheme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

function seatCounts(flight) {
  const filled = flight.veterans + flight.guardians + flight.crew;
  const open = Math.max(0, flight.capacity - filled);
  return { filled, open };
}

function mountRow(flight, { dark = false } = {}) {
  if (dark) {
    // Earlier ThemeProvider mounts persist mui-mode=light; ignore that store.
    localStorage.clear();
    render(
      <ThemeProvider theme={darkTheme} defaultMode="dark" storageWindow={null}>
        <FlightPastRow flight={flight} />
      </ThemeProvider>
    );
  } else {
    renderWithTheme(<FlightPastRow flight={flight} />);
  }
  return screen.getByRole('button', { name: /Autumn2098/ });
}

function progressbarValues(bar) {
  return {
    /* eslint-disable testing-library/no-node-access -- numeric ARIA comparison */
    now: Number(bar.getAttribute('aria-valuenow')),
    min: Number(bar.getAttribute('aria-valuemin')),
    max: Number(bar.getAttribute('aria-valuemax')),
    /* eslint-enable testing-library/no-node-access */
  };
}

function expectExistingPastRowControls(row) {
  expect(within(row).getByText('Completed')).toBeInTheDocument();
  expect(within(row).getByText(/Oct 1, 2098/)).toBeInTheDocument();
}

function expectSeatBarContents(row, flight, { mode = 'light' } = {}) {
  const { filled, open } = seatCounts(flight);
  expect(within(row).getByText('Seats')).toBeInTheDocument();
  expect(within(row).getByText(new RegExp(`${filled} / ${flight.capacity} filled`))).toBeInTheDocument();
  expect(within(row).getByText(new RegExp(`${open} open`))).toBeInTheDocument();
  expect(within(row).getByText(`Vets ${flight.veterans}`)).toBeInTheDocument();
  expect(within(row).getByText(`Grds ${flight.guardians}`)).toBeInTheDocument();
  expect(within(row).getByText(`Crew ${flight.crew}`)).toBeInTheDocument();
  expect(row).not.toHaveTextContent(`Capacity ${flight.capacity}`);
  expectExistingPastRowControls(row);

  const bar = within(row).getByRole('progressbar');
  expect(bar).toHaveAccessibleName(/\S/);
  const values = progressbarValues(bar);
  expect(values.min).toBe(0);
  expect(values.now).toBeLessThanOrEqual(values.max);
  if (filled <= flight.capacity) {
    // eslint-disable-next-line jest-dom/prefer-to-have-value -- ARIA progressbar, not an input
    expect(bar).toHaveAttribute('aria-valuenow', String(filled));
    expect(bar).toHaveAttribute('aria-valuemax', String(flight.capacity));
  } else {
    expect([flight.capacity, Math.max(flight.capacity, filled)]).toContain(values.max);
  }

  expect(within(row).getByText(`${open} open`)).toHaveStyle({
    color: mode === 'dark' ? chateauGreen[500] : chateauGreen[700],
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
    expect(within(row).getByText(/0 \/ 180 filled/)).toBeInTheDocument();
    expect(within(row).getByText(/180 open/)).toBeInTheDocument();
  });

  test('shows over-capacity fill with valid ARIA and all three legend counts', () => {
    const overCapacityFlight = {
      ...countedPastFlight,
      veterans: 90,
      guardians: 80,
      crew: 20,
    };
    const row = mountRow(overCapacityFlight);
    expectSeatBarContents(row, overCapacityFlight);
    expect(within(row).getByText(/190 \/ 180 filled/)).toBeInTheDocument();
    expect(within(row).getByText(/0 open/)).toBeInTheDocument();
    const values = progressbarValues(within(row).getByRole('progressbar'));
    expect(values.now).toBeLessThanOrEqual(values.max);
  });

  test('does not render NaN when capacity and filled are both zero', () => {
    const zeroFlight = {
      ...countedPastFlight,
      capacity: 0,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    const row = mountRow(zeroFlight);
    expect(within(row).getByText(/0 \/ 0 filled/)).toBeInTheDocument();
    expect(within(row).getByText(/0 open/)).toBeInTheDocument();
    expect(within(row).queryByText(/NaN/i)).not.toBeInTheDocument();
    const values = progressbarValues(within(row).getByRole('progressbar'));
    expect(Number.isNaN(values.now)).toBe(false);
    expect(Number.isNaN(values.max)).toBe(false);
  });

  test('uses the dark-mode open-seats color token', () => {
    const row = mountRow(countedPastFlight, { dark: true });
    expectSeatBarContents(row, countedPastFlight, { mode: 'dark' });
    expect(within(row).getByText('7 open')).toHaveStyle({ color: chateauGreen[500] });
  });

  test.each([
    ['undefined counts', { veterans: undefined, guardians: undefined, crew: undefined }],
    ['null counts', { veterans: null, guardians: null, crew: null }],
    ['non-numeric counts', { veterans: '86', guardians: '78', crew: '9' }],
    ['a missing crew count', { veterans: 86, guardians: 78, crew: undefined }],
  ])('falls back to Capacity in the subtitle when %s', (_label, counts) => {
    const row = mountRow({ ...countedPastFlight, ...counts });
    expect(row).toHaveTextContent('Capacity 180');
    expect(within(row).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(row).queryByText('Seats')).not.toBeInTheDocument();
    expectExistingPastRowControls(row);
  });
});
