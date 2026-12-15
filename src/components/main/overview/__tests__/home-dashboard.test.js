import React from 'react';
import { createTheme } from '@mui/material/styles';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { dayjs } from '@/lib/dayjs';
import { rosterOutlinedSemanticChipSx } from '@/components/main/flight/roster-accessible-chips';
import { HomeDashboard } from '@/components/main/overview/home-dashboard';
import { span } from '@/components/main/shared/__tests__/grid-size';

import { dashboardFixture, emptyFlightSummary, flightSummary } from './dashboard-fixture';

const mockPush = jest.fn();
const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getDashboard: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: ['records:read'],
    hasAccess: true,
  }),
}));

/**
 * Stacked bars use one progressbar per metric. Segment nodes inside the
 * capacity, confirmed, seated, and medical forms bars are marked
 * data-segment="veterans" | "guardians" | "crew". Width is
 * percentOf(count, denominator) as a percent.
 */
const BAR_NAMES = [
  'Capacity',
  'Confirmed',
  'Seated',
  'Veteran mail received',
  'Guardian training complete',
  'Crew training complete',
  'Medical forms',
];

// Same stroke the roster uses for an outlined warning chip. Home dashboard tests
// render without a ThemeProvider, so this is the default theme the bar will read.
const warningChipSx = rosterOutlinedSemanticChipSx(createTheme(), 'warning');

function flightCard(name) {
  const heading = screen.getByRole('heading', { name });
  const card = heading.closest('.MuiCard-root');
  if (!card) {
    throw new Error(`Expected ${name} to be inside a card`);
  }
  return card;
}

function barRegion(card, name) {
  const bar = within(card).getByRole('progressbar', { name });
  const region = bar.parentElement;
  if (!region) {
    throw new Error(`Expected ${name} progressbar to sit inside a metric region`);
  }
  return region;
}

function expectBar(card, name, { value, label }) {
  const bar = within(card).getByRole('progressbar', { name });
  expect(bar).toHaveAttribute('aria-valuemin', '0');
  expect(bar).toHaveAttribute('aria-valuemax', '100');
  // Progressbar metrics use aria-valuenow, not form value.
  // eslint-disable-next-line jest-dom/prefer-to-have-value -- ARIA progressbar, not an input
  expect(bar).toHaveAttribute('aria-valuenow', String(value));
  expect(within(barRegion(card, name)).getByText(label)).toBeInTheDocument();
  return bar;
}

function expectSegments(bar, widths) {
  for (const segment of Object.keys(widths)) {
    expect(bar.querySelector(`[data-segment="${segment}"]`)).not.toBeNull();
  }
  expect(Object.keys(widths)).toHaveLength(3);
  expect(bar.querySelector('[data-segment="available"]')).toBeNull();
}

function expectSegmentWidths(bar, widths) {
  expectSegments(bar, widths);
  for (const [segment, width] of Object.entries(widths)) {
    expect(bar.querySelector(`[data-segment="${segment}"]`)).toHaveStyle({ width: `${width}%` });
  }
}

function expectMissingChip(card, { count, label }) {
  const region = barRegion(card, 'Medical forms');
  const labelNode = within(region).getByText(label);
  const missingText = within(region).getByText(`${count} missing`);
  const chip = missingText.closest('.MuiChip-root');
  expect(chip).not.toBeNull();
  expect(chip).toHaveClass('MuiChip-outlined');
  expect(chip).toHaveClass('MuiChip-sizeSmall');
  expect(chip).toHaveStyle({ color: warningChipSx.color, fontWeight: String(warningChipSx.fontWeight) });
  expect(labelNode.parentElement).toContainElement(chip);
  expect(labelNode.compareDocumentPosition(chip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  return chip;
}

function expectNoMissingChip(card) {
  expect(within(card).queryByText(/missing/i)).not.toBeInTheDocument();
}

/**
 * Drop or replace medical_form on the named buckets. Undefined removes the
 * field, which is what an older dashboard payload does.
 */
function withMedicalForm(flight, buckets, value) {
  const next = {
    ...flight,
    veterans: { ...flight.veterans },
    guardians: { ...flight.guardians },
    crew: { ...flight.crew },
  };
  for (const bucket of buckets) {
    if (value === undefined) {
      delete next[bucket].medical_form;
    } else {
      next[bucket].medical_form = value;
    }
  }
  return next;
}

describe('HomeDashboard', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getDashboard.mockReset();
    api.getDashboard.mockResolvedValue(dashboardFixture());
  });

  test('loads the dashboard and lists each non-zero waitlist type plus the total', async () => {
    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Waitlist' })).toBeInTheDocument();
    expect(api.getDashboard).toHaveBeenCalledTimes(1);
    expect(api.getDashboard).toHaveBeenCalledWith();

    const card = flightCard('Waitlist');
    const visibleTypes = ['Korea', 'Vietnam', 'Cold War', 'Gulf War', 'Other'];
    const nodes = visibleTypes.map((type) => within(card).getByText(type));
    for (let index = 0; index < nodes.length - 1; index += 1) {
      expect(nodes[index].compareDocumentPosition(nodes[index + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }

    expect(within(card).getByText('5')).toBeInTheDocument();
    expect(within(card).getByText('277')).toBeInTheDocument();
    expect(within(card).getByText('168')).toBeInTheDocument();
    expect(within(card).getByText('35')).toBeInTheDocument();
    expect(within(card).getByText('11')).toBeInTheDocument();
    expect(within(card).getByText('Total')).toBeInTheDocument();
    expect(within(card).getByText('496')).toBeInTheDocument();
    expect(within(card).queryByText('WWII')).not.toBeInTheDocument();
    expect(within(card).queryByText('Afghanistan')).not.toBeInTheDocument();
    expect(within(card).queryByText('Iraq')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  test('follows API key order for an extra veteran type and adds it to the total', async () => {
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        veterans: {
          WWII: 0,
          Korea: 5,
          Modern: 4,
          Vietnam: 277,
          'Cold War': 168,
          'Gulf War': 35,
          Afghanistan: 0,
          Iraq: 0,
          Other: 11,
        },
      })
    );

    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Waitlist' })).toBeInTheDocument();
    const card = flightCard('Waitlist');
    const korea = within(card).getByText('Korea');
    const modern = within(card).getByText('Modern');
    const vietnam = within(card).getByText('Vietnam');
    expect(korea.compareDocumentPosition(modern) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(modern.compareDocumentPosition(vietnam) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(card).getByText('4')).toBeInTheDocument();
    expect(within(card).getByText('500')).toBeInTheDocument();
    expect(within(card).queryByText('WWII')).not.toBeInTheDocument();
  });

  test('opens the waitlist and the matching flight detail when a card is clicked', async () => {
    const user = userEvent.setup();
    render(<HomeDashboard />);

    await user.click(await screen.findByRole('heading', { name: 'Waitlist' }));
    expect(mockPush).toHaveBeenCalledWith(paths.main.waitlist.list);

    await user.click(screen.getByRole('heading', { name: 'Test Flight A' }));
    expect(mockPush).toHaveBeenCalledWith(paths.main.flights.details('flight-a'));

    await user.click(screen.getByRole('heading', { name: 'Test Flight B' }));
    expect(mockPush).toHaveBeenCalledWith(paths.main.flights.details('flight-b'));
  });

  test('shows each flight name, date, and X of Y bars', async () => {
    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight A' })).toBeInTheDocument();
    expect(screen.getByText(dayjs('2026-09-18').format('MMMM DD, YYYY'))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Test Flight B' })).toBeInTheDocument();
    expect(screen.getByText(dayjs('2026-10-02').format('MMMM DD, YYYY'))).toBeInTheDocument();

    const card = flightCard('Test Flight A');
    const capacity = expectBar(card, 'Capacity', { value: 91, label: '250 of 274' });
    const confirmed = expectBar(card, 'Confirmed', { value: 99, label: '248 of 250' });
    const seated = expectBar(card, 'Seated', { value: 100, label: '250 of 250' });
    const vetMailBar = expectBar(card, 'Veteran mail received', { value: 93, label: '102 of 110' });
    const guardianTrainingBar = expectBar(card, 'Guardian training complete', {
      value: 100,
      label: '125 of 125',
    });
    const crewTrainingBar = expectBar(card, 'Crew training complete', { value: 100, label: '15 of 15' });
    expectBar(card, 'Medical forms', { value: 96, label: '240 of 250' });

    for (const bar of [vetMailBar, guardianTrainingBar, crewTrainingBar]) {
      expect(bar.firstElementChild).not.toBeNull();
    }

    expectSegments(capacity, { veterans: 40, guardians: 46, crew: 5 });
    expectSegments(confirmed, { veterans: 44, guardians: 49, crew: 6 });
    expectSegments(seated, { veterans: 44, guardians: 50, crew: 6 });
  });

  test('renders an empty bar and 0 of 0 when a denominator is 0', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        flights: [
          emptyFlightSummary(),
          flightSummary({
            id: 'flight-d',
            name: 'Test Flight D',
            flight_date: '2026-12-01',
            capacity: 0,
            available_seats: 0,
            veterans: { assigned: 0, confirmed: 0, seated: 0, mail_received: 0, medical_form: 0 },
            guardians: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0, medical_form: 0 },
            crew: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0, medical_form: 0 },
          }),
        ],
      })
    );

    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight B' })).toBeInTheDocument();
    const emptyCard = flightCard('Test Flight B');
    expectBar(emptyCard, 'Capacity', { value: 0, label: '0 of 274' });
    for (const name of BAR_NAMES.filter((name) => name !== 'Capacity')) {
      expectBar(emptyCard, name, { value: 0, label: '0 of 0' });
    }

    const zeroCapacity = flightCard('Test Flight D');
    for (const name of BAR_NAMES) {
      expectBar(zeroCapacity, name, { value: 0, label: '0 of 0' });
    }
    expect(within(zeroCapacity).getAllByText('0 of 0')).toHaveLength(BAR_NAMES.length);

    expect(document.body).not.toHaveTextContent(/NaN|Infinity/);
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  test('clamps the bar at 100 and still shows the real X of Y counts', async () => {
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        flights: [
          flightSummary({
            id: 'flight-c',
            name: 'Test Flight C',
            flight_date: '2026-11-01',
            capacity: 10,
            available_seats: -10,
            veterans: { assigned: 20, confirmed: 20, seated: 0, mail_received: 25 },
            guardians: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0 },
            crew: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0 },
          }),
        ],
      })
    );

    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight C' })).toBeInTheDocument();
    const card = flightCard('Test Flight C');
    expectBar(card, 'Capacity', { value: 100, label: '20 of 10' });
    expectBar(card, 'Veteran mail received', { value: 100, label: '25 of 20' });
    expect(document.body).not.toHaveTextContent(/NaN|Infinity/);
  });

  test('shows a stacked Medical forms bar after crew training', async () => {
    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight A' })).toBeInTheDocument();
    const card = flightCard('Test Flight A');
    const bars = within(card).getAllByRole('progressbar');
    expect(bars.map((bar) => bar.getAttribute('aria-label'))).toEqual(BAR_NAMES);

    // 105 + 120 + 15 received out of 250 assigned. Segment widths are
    // percentOf(bucket.medical_form, assigned total), the same denominator Confirmed uses.
    const medical = expectBar(card, 'Medical forms', { value: 96, label: '240 of 250' });
    expectSegmentWidths(medical, { veterans: 42, guardians: 48, crew: 6 });
  });

  test('shows an outlined warning chip when medical forms are outstanding', async () => {
    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight A' })).toBeInTheDocument();
    const card = flightCard('Test Flight A');
    expectMissingChip(card, { count: 10, label: '240 of 250' });
    expect(within(card).getAllByText(/missing/i)).toHaveLength(1);
    for (const name of BAR_NAMES.filter((name) => name !== 'Medical forms')) {
      expect(within(barRegion(card, name)).queryByText(/missing/i)).not.toBeInTheDocument();
    }
  });

  test('shows no missing chip when every medical form is in', async () => {
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        flights: [
          flightSummary({
            id: 'flight-f',
            name: 'Test Flight F',
            flight_date: '2026-11-08',
            veterans: {
              assigned: 110,
              confirmed: 110,
              seated: 110,
              mail_received: 102,
              medical_form: 110,
            },
            guardians: {
              assigned: 125,
              confirmed: 123,
              seated: 125,
              training_complete: 125,
              medical_form: 125,
            },
            crew: {
              assigned: 15,
              confirmed: 15,
              seated: 15,
              training_complete: 15,
              medical_form: 15,
            },
          }),
        ],
      })
    );

    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight F' })).toBeInTheDocument();
    const card = flightCard('Test Flight F');
    const medical = expectBar(card, 'Medical forms', { value: 100, label: '250 of 250' });
    expectSegmentWidths(medical, { veterans: 44, guardians: 50, crew: 6 });
    expectNoMissingChip(card);
  });

  test('shows an empty Medical forms bar and no missing chip when nobody is assigned', async () => {
    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight B' })).toBeInTheDocument();
    const card = flightCard('Test Flight B');
    const medical = expectBar(card, 'Medical forms', { value: 0, label: '0 of 0' });
    expect(medical.querySelector('[data-segment]')).toBeNull();
    expectNoMissingChip(card);
  });

  test('shows 0 of N and a missing chip when every medical_form count is zero', async () => {
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        flights: [
          flightSummary({
            id: 'flight-h',
            name: 'Test Flight H',
            flight_date: '2026-12-08',
            capacity: 8,
            available_seats: 0,
            veterans: { assigned: 4, confirmed: 4, seated: 4, mail_received: 4, medical_form: 0 },
            guardians: { assigned: 3, confirmed: 3, seated: 3, training_complete: 3, medical_form: 0 },
            crew: { assigned: 1, confirmed: 1, seated: 1, training_complete: 1, medical_form: 0 },
          }),
        ],
      })
    );

    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Test Flight H' })).toBeInTheDocument();
    const card = flightCard('Test Flight H');
    const medical = expectBar(card, 'Medical forms', { value: 0, label: '0 of 8' });
    expectSegmentWidths(medical, { veterans: 0, guardians: 0, crew: 0 });
    expectMissingChip(card, { count: 8, label: '0 of 8' });
  });

  test.each([
    ['all buckets omit medical_form', ['veterans', 'guardians', 'crew'], undefined],
    ['crew omits medical_form', ['crew'], undefined],
    ['veterans medical_form is null', ['veterans'], null],
    ['guardians medical_form is NaN', ['guardians'], Number.NaN],
    ['crew medical_form is Infinity', ['crew'], Number.POSITIVE_INFINITY],
  ])('hides Medical forms when %s', async (_label, buckets, value) => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        flights: [
          withMedicalForm(
            flightSummary({
              id: 'flight-e',
              name: 'Test Flight E',
              flight_date: '2026-11-20',
            }),
            buckets,
            value
          ),
        ],
      })
    );

    try {
      render(<HomeDashboard />);

      expect(await screen.findByRole('heading', { name: 'Test Flight E' })).toBeInTheDocument();
      const card = flightCard('Test Flight E');
      expectBar(card, 'Capacity', { value: 91, label: '250 of 274' });
      expectBar(card, 'Confirmed', { value: 99, label: '248 of 250' });
      expectBar(card, 'Seated', { value: 100, label: '250 of 250' });
      expectBar(card, 'Veteran mail received', { value: 93, label: '102 of 110' });
      expectBar(card, 'Guardian training complete', { value: 100, label: '125 of 125' });
      expectBar(card, 'Crew training complete', { value: 100, label: '15 of 15' });
      expect(within(card).getAllByRole('progressbar')).toHaveLength(BAR_NAMES.length - 1);
      expect(within(card).queryByRole('progressbar', { name: 'Medical forms' })).not.toBeInTheDocument();
      expect(within(card).queryByText('0 of 250')).not.toBeInTheDocument();
      expectNoMissingChip(card);
      expect(card).not.toHaveTextContent(/NaN|Infinity/);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  test('clamps Medical forms at 100 and shows the real count without a missing chip', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    api.getDashboard.mockResolvedValue(
      dashboardFixture({
        flights: [
          flightSummary({
            id: 'flight-g',
            name: 'Test Flight G',
            flight_date: '2026-12-12',
            capacity: 10,
            available_seats: -10,
            veterans: { assigned: 20, confirmed: 20, seated: 0, mail_received: 20, medical_form: 25 },
            guardians: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0, medical_form: 0 },
            crew: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0, medical_form: 0 },
          }),
        ],
      })
    );

    try {
      render(<HomeDashboard />);

      expect(await screen.findByRole('heading', { name: 'Test Flight G' })).toBeInTheDocument();
      const card = flightCard('Test Flight G');
      const medical = expectBar(card, 'Medical forms', { value: 100, label: '25 of 20' });
      expectSegmentWidths(medical, { veterans: 100, guardians: 0, crew: 0 });
      expectNoMissingChip(card);
      expect(card).not.toHaveTextContent(/NaN|Infinity/);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  test('shows the existing circular loading indicator until the dashboard arrives', async () => {
    let resolveDashboard;
    api.getDashboard.mockReturnValue(
      new Promise((resolve) => {
        resolveDashboard = resolve;
      })
    );

    render(<HomeDashboard />);

    expect(document.querySelector('.MuiCircularProgress-root')).not.toBeNull();
    expect(screen.queryByRole('heading', { name: 'Test Flight A' })).not.toBeInTheDocument();

    await act(async () => {
      resolveDashboard(dashboardFixture());
    });

    expect(await screen.findByRole('heading', { name: 'Test Flight A' })).toBeInTheDocument();
    expect(document.querySelector('.MuiCircularProgress-root')).toBeNull();
  });

  test('shows an empty upcoming-flights message and still shows the waitlist', async () => {
    api.getDashboard.mockResolvedValue(dashboardFixture({ flights: [] }));

    render(<HomeDashboard />);

    expect(await screen.findByText('No upcoming flights')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Waitlist' })).toBeInTheDocument();
    expect(screen.getByText('277')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Test Flight A' })).not.toBeInTheDocument();
  });

  test('shows the request error and no flight cards when the dashboard fails', async () => {
    api.getDashboard.mockRejectedValue(new Error('Network error'));

    render(<HomeDashboard />);

    expect(await screen.findByText('Network error')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Test Flight A' })).not.toBeInTheDocument();
  });

  test('stacks the waitlist and flight cards in one column at the xs breakpoint', async () => {
    render(<HomeDashboard />);

    expect(await screen.findByRole('heading', { name: 'Waitlist' })).toBeInTheDocument();
    for (const name of ['Waitlist', 'Test Flight A', 'Test Flight B']) {
      const heading = screen.getByRole('heading', { name });
      const item = heading.closest('.MuiGrid2-root:not(.MuiGrid2-container)');
      expect(item).not.toBeNull();
      expect(span(item.className, 'xs')).toBe(12);
    }
  });
});
