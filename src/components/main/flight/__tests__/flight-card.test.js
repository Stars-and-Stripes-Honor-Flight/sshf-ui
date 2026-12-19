import React from 'react';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import '@testing-library/jest-dom';

import { FlightCard } from '@/components/main/flight/flight-card';
import { chateauGreen } from '@/styles/theme/colors';
import { createTheme } from '@/styles/theme/create-theme';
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

const darkTheme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

function seatCounts(flight) {
  const filled = flight.veterans + flight.guardians + flight.crew;
  const open = Math.max(0, flight.capacity - filled);
  return { filled, open };
}

function mountCard(flight, { dark = false } = {}) {
  if (dark) {
    // Earlier ThemeProvider mounts persist mui-mode=light; ignore that store.
    localStorage.clear();
    render(
      <ThemeProvider theme={darkTheme} defaultMode="dark" storageWindow={null}>
        <FlightCard flight={flight} />
      </ThemeProvider>
    );
  } else {
    renderWithTheme(<FlightCard flight={flight} />);
  }
}

function seatBar() {
  return screen.getByRole('progressbar');
}

function progressbarValues(bar) {
  return {
    // Progressbar metrics live on ARIA attributes, not form values.
    /* eslint-disable testing-library/no-node-access -- numeric ARIA comparison */
    now: Number(bar.getAttribute('aria-valuenow')),
    min: Number(bar.getAttribute('aria-valuemin')),
    max: Number(bar.getAttribute('aria-valuemax')),
    /* eslint-enable testing-library/no-node-access */
  };
}

function expectSeatBarContents(flight, { mode = 'light' } = {}) {
  const { filled, open } = seatCounts(flight);
  expect(screen.getByText('Seats')).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`${filled} / ${flight.capacity} filled`))).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`${open} open`))).toBeInTheDocument();
  expect(screen.getByText(`Vets ${flight.veterans}`)).toBeInTheDocument();
  expect(screen.getByText(`Grds ${flight.guardians}`)).toBeInTheDocument();
  expect(screen.getByText(`Crew ${flight.crew}`)).toBeInTheDocument();
  expect(screen.queryByText(`Capacity ${flight.capacity}`)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Open Roster' })).toBeInTheDocument();
  expect(screen.getByText(/Mar 6, 2099/)).toBeInTheDocument();

  const bar = seatBar();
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

  const openNode = screen.getByText(`${open} open`);
  expect(openNode).toHaveStyle({
    color: mode === 'dark' ? chateauGreen[500] : chateauGreen[700],
  });
}

describe('FlightCard seat bar (#448)', () => {
  test('renders the combined Veterans / Guardians / Crew seat bar when counts are numbers', () => {
    mountCard(countedFlight);
    expectSeatBarContents(countedFlight);
  });

  test('treats zero counts as present and shows an empty bar instead of the capacity fallback', () => {
    const emptyFlight = {
      ...countedFlight,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    mountCard(emptyFlight);
    expectSeatBarContents(emptyFlight);
    expect(screen.getByText(/0 \/ 180 filled/)).toBeInTheDocument();
    expect(screen.getByText(/180 open/)).toBeInTheDocument();
  });

  test('shows over-capacity fill with valid ARIA and all three legend counts', () => {
    const overCapacityFlight = {
      ...countedFlight,
      veterans: 90,
      guardians: 80,
      crew: 20,
    };
    mountCard(overCapacityFlight);
    expectSeatBarContents(overCapacityFlight);
    expect(screen.getByText(/190 \/ 180 filled/)).toBeInTheDocument();
    expect(screen.getByText(/0 open/)).toBeInTheDocument();
    expect(screen.getByText('Vets 90')).toBeInTheDocument();
    expect(screen.getByText('Grds 80')).toBeInTheDocument();
    expect(screen.getByText('Crew 20')).toBeInTheDocument();
    const values = progressbarValues(seatBar());
    expect(values.now).toBeLessThanOrEqual(values.max);
  });

  test('does not render NaN when capacity and filled are both zero', () => {
    const zeroFlight = {
      ...countedFlight,
      capacity: 0,
      veterans: 0,
      guardians: 0,
      crew: 0,
    };
    mountCard(zeroFlight);
    expect(screen.getByText(/0 \/ 0 filled/)).toBeInTheDocument();
    expect(screen.getByText(/0 open/)).toBeInTheDocument();
    expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
    const values = progressbarValues(seatBar());
    expect(Number.isNaN(values.now)).toBe(false);
    expect(Number.isNaN(values.max)).toBe(false);
  });

  test('uses the dark-mode open-seats color token', () => {
    mountCard(countedFlight, { dark: true });
    expectSeatBarContents(countedFlight, { mode: 'dark' });
    expect(screen.getByText('16 open')).toHaveStyle({ color: chateauGreen[500] });
  });

  test.each([
    ['undefined counts', { veterans: undefined, guardians: undefined, crew: undefined }],
    ['null counts', { veterans: null, guardians: null, crew: null }],
    ['non-numeric counts', { veterans: '82', guardians: '74', crew: '8' }],
    ['a missing crew count', { veterans: 82, guardians: 74, crew: undefined }],
  ])('falls back to Capacity when %s', (_label, counts) => {
    mountCard({ ...countedFlight, ...counts });
    expect(screen.getByText('Capacity 180')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByText('Seats')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Roster' })).toBeInTheDocument();
  });
});
