import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { dayjs } from '@/lib/dayjs';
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
 * capacity, confirmed, and seated bars are marked data-segment="veterans" |
 * "guardians" | "crew". Width is percentOf(count, denominator) as a percent.
 * Stacked segment colors: veterans honorFlightBlue[500], guardians redOrange[500],
 * crew california[500]. Single-metric bars use chateauGreen[500].
 */
const SEGMENT_COLORS = {
  veterans: '#0066ff',
  guardians: '#f04438',
  crew: '#fb9c0c',
};

const SINGLE_BAR_COLOR = '#16b364';

const BAR_NAMES = [
  'Capacity',
  'Confirmed',
  'Seated',
  'Veteran mail received',
  'Guardian training complete',
  'Crew training complete',
];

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
  expect(bar).toHaveAttribute('aria-valuenow', String(value));
  expect(Number.isFinite(Number(bar.getAttribute('aria-valuenow')))).toBe(true);
  expect(within(barRegion(card, name)).getByText(label)).toBeInTheDocument();
  return bar;
}

function expectSegments(bar, widths) {
  const colors = [];
  for (const [segment, width] of Object.entries(widths)) {
    const el = bar.querySelector(`[data-segment="${segment}"]`);
    expect(el).not.toBeNull();
    expect(el).toHaveStyle({
      backgroundColor: SEGMENT_COLORS[segment],
      width: `${width}%`,
    });
    colors.push(SEGMENT_COLORS[segment]);
  }
  expect(new Set(colors).size).toBe(3);
  expect(bar.querySelector('[data-segment="available"]')).toBeNull();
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

    for (const bar of [vetMailBar, guardianTrainingBar, crewTrainingBar]) {
      const fill = bar.firstElementChild;
      expect(fill).not.toBeNull();
      expect(fill).toHaveStyle({ backgroundColor: SINGLE_BAR_COLOR });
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
            veterans: { assigned: 0, confirmed: 0, seated: 0, mail_received: 0 },
            guardians: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0 },
            crew: { assigned: 0, confirmed: 0, seated: 0, training_complete: 0 },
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

    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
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
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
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
