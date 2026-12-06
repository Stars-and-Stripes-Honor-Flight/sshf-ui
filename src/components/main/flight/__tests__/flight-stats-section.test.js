import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FlightStatsSection } from '../flight-stats-section';

const mockStats = {
  flight: {
    'Confirmed': 10,
    'Pending': 5,
    'None': 2,
  },
  tours: {
    'Morning': 8,
    'Afternoon': 7,
    'None': 2,
  },
  buses: {
    'Alpha1': 6,
    'Alpha2': 5,
    'Bravo1': 4,
    'None': 2,
  },
};

describe('FlightStatsSection', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  test('renders with "Flight Statistics" header text', () => {
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    expect(screen.getByText('Flight Statistics')).toBeInTheDocument();
  });

  test('defaults to collapsed state', () => {
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    // Stats content should not be visible initially
    const flightBreakdown = screen.queryByText('Flight Breakdown');
    expect(flightBreakdown).not.toBeVisible();
  });

  test('expands when header is clicked', async () => {
    const user = userEvent.setup();
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    const header = screen.getByText('Flight Statistics');
    await user.click(header);
    
    // After expansion, stats content should be visible
    await waitFor(() => {
      expect(screen.getByText('Flight Breakdown')).toBeVisible();
      expect(screen.getByText('Tour Breakdown')).toBeVisible();
      expect(screen.getByText('Bus Breakdown')).toBeVisible();
    });
  });

  test('collapses when header is clicked twice', async () => {
    const user = userEvent.setup();
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    const header = screen.getByText('Flight Statistics');
    
    // Expand
    await user.click(header);
    await waitFor(() => {
      expect(screen.getByText('Flight Breakdown')).toBeVisible();
    });
    
    // Collapse
    await user.click(header);
    await waitFor(() => {
      expect(screen.queryByText('Flight Breakdown')).not.toBeVisible();
    });
  });

  test('persists expanded state to sessionStorage', async () => {
    const user = userEvent.setup();
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    const header = screen.getByText('Flight Statistics');
    await user.click(header);
    
    await waitFor(() => {
      const stored = sessionStorage.getItem('flight-stats-expanded-flight-123');
      expect(stored).toBe('true');
    });
  });

  test('restores expanded state from sessionStorage', () => {
    sessionStorage.setItem('flight-stats-expanded-flight-456', 'true');
    
    render(<FlightStatsSection stats={mockStats} flightId="flight-456" />);
    
    // Should be expanded based on stored state
    expect(screen.getByText('Flight Breakdown')).toBeVisible();
    expect(screen.getByText('Tour Breakdown')).toBeVisible();
    expect(screen.getByText('Bus Breakdown')).toBeVisible();
  });

  test('uses flight-specific storage key', async () => {
    const user = userEvent.setup();
    
    // Render for flight-1, expand it
    const { unmount } = render(<FlightStatsSection stats={mockStats} flightId="flight-1" />);
    await user.click(screen.getByText('Flight Statistics'));
    
    await waitFor(() => {
      expect(sessionStorage.getItem('flight-stats-expanded-flight-1')).toBe('true');
    });
    
    unmount();
    
    // Render for flight-2, should be collapsed (different key)
    render(<FlightStatsSection stats={mockStats} flightId="flight-2" />);
    expect(screen.queryByText('Flight Breakdown')).not.toBeVisible();
    expect(sessionStorage.getItem('flight-stats-expanded-flight-2')).toBeNull();
  });

  test('displays all stat categories when expanded', async () => {
    const user = userEvent.setup();
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    await user.click(screen.getByText('Flight Statistics'));
    
    await waitFor(() => {
      // Flight stats
      expect(screen.getByText('Confirmed')).toBeInTheDocument();
      expect(screen.getByText('Pending')).toBeInTheDocument();
      
      // Tour stats
      expect(screen.getByText('Morning')).toBeInTheDocument();
      expect(screen.getByText('Afternoon')).toBeInTheDocument();
      
      // Bus stats
      expect(screen.getByText('Alpha1')).toBeInTheDocument();
      expect(screen.getByText('Alpha2')).toBeInTheDocument();
      expect(screen.getByText('Bravo1')).toBeInTheDocument();
    });
  });

  test('returns null when stats is undefined', () => {
    const { container } = render(<FlightStatsSection stats={undefined} flightId="flight-123" />);
    expect(container.firstChild).toBeNull();
  });

  test('returns null when stats is null', () => {
    const { container } = render(<FlightStatsSection stats={null} flightId="flight-123" />);
    expect(container.firstChild).toBeNull();
  });

  test('handles sessionStorage errors gracefully', async () => {
    const user = userEvent.setup();
    
    // Mock sessionStorage to throw an error
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage quota exceeded');
    });
    
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    // Should still toggle without crashing
    const header = screen.getByText('Flight Statistics');
    await user.click(header);
    
    await waitFor(() => {
      expect(screen.getByText('Flight Breakdown')).toBeVisible();
    });
    
    setItemSpy.mockRestore();
  });

  test('highlights "None" entries in red when count > 0', async () => {
    const user = userEvent.setup();
    render(<FlightStatsSection stats={mockStats} flightId="flight-123" />);
    
    await user.click(screen.getByText('Flight Statistics'));
    
    await waitFor(() => {
      // Find all "None" text elements
      const noneElements = screen.getAllByText('None');
      // Should have 3 "None" labels (flight, tours, buses)
      expect(noneElements.length).toBe(3);
    });
  });
});

/**
 * byType display contract (issue #310). Tests only — FlightStatsSection does not
 * render these columns yet, so the table assertions fail until implementation.
 *
 * When stats.byType[section][key] has Veteran, Guardian, Crew, and Other:
 * - Each breakdown is a region named Flight Breakdown, Tour Breakdown, or Bus Breakdown.
 * - Rows with a complete byType entry sit in one compact table (Mui Table size="small")
 *   with that same accessible name. Header row matches the roster table: background
 *   rgba(0, 0, 0, 0.04) and fontWeight 600. Numeric columns are right-aligned.
 * - Column order: blank row-label header, Vets, Guardians, Crew, then Other only when
 *   at least one row in THAT table has Other > 0, then Total.
 * - Vets, Guardians, Crew, and Total show the integer, including 0. An Other cell is
 *   empty when that row's Other is 0. Total is the existing combined stats number,
 *   which equals Veteran + Guardian + Crew + Other.
 * - Row order follows the existing stats object. A key that exists only on byType
 *   is not an extra row. The row label is a rowheader showing the API key
 *   (Alpha, Alpha1, None), the same strings the panel shows today.
 * - A None row whose total is greater than 0 keeps today's red treatment:
 *   row background rgba(211, 47, 47, 0.08), and the label plus the Total value use
 *   color var(--mui-palette-error-main). A None total of 0 does not.
 * - Missing byType, a missing section, a missing row key, or a row value without all
 *   four categories falls back to today's label-and-number row for that section or
 *   row. Rendering does not throw.
 * - Flight and Tour stay in the first card; Bus stays in the second. No separate
 *   mobile layout — the existing column/row card stack wraps the tables.
 */
const NONE_HIGHLIGHT_BACKGROUND = 'rgba(211, 47, 47, 0.08)';
const NONE_HIGHLIGHT_COLOR = 'var(--mui-palette-error-main)';
const TABLE_HEADER_BACKGROUND = 'rgba(0, 0, 0, 0.04)';

function typeCounts(veteran, guardian, crew, other) {
  return { Veteran: veteran, Guardian: guardian, Crew: crew, Other: other };
}

const splitStats = {
  flight: { Alpha: 60, Bravo: 40, None: 2 },
  tours: { Alpha: 70, Bravo: 21, None: 4 },
  buses: { Alpha1: 24, Alpha4: 9, Bravo1: 12, None: 4 },
  byType: {
    flight: {
      Alpha: typeCounts(30, 22, 8, 0),
      Bravo: typeCounts(20, 18, 2, 0),
      None: typeCounts(1, 1, 0, 0),
    },
    tours: {
      Alpha: typeCounts(34, 28, 8, 0),
      Bravo: typeCounts(10, 9, 2, 0),
      None: typeCounts(2, 1, 1, 0),
    },
    buses: {
      Alpha1: typeCounts(12, 8, 4, 0),
      Alpha4: typeCounts(4, 3, 2, 0),
      Bravo1: typeCounts(6, 5, 1, 0),
      None: typeCounts(2, 1, 1, 0),
    },
  },
};

const mixedOtherStats = {
  flight: { Alpha: 10, Bravo: 5, None: 0 },
  tours: { Alpha: 11, Bravo: 6, None: 0 },
  buses: { Alpha1: 8, Bravo2: 6, None: 0 },
  byType: {
    flight: {
      Alpha: typeCounts(4, 3, 2, 1),
      Bravo: typeCounts(2, 2, 1, 0),
      None: typeCounts(0, 0, 0, 0),
    },
    tours: {
      Alpha: typeCounts(5, 4, 2, 0),
      Bravo: typeCounts(3, 2, 1, 0),
      None: typeCounts(0, 0, 0, 0),
    },
    buses: {
      Alpha1: typeCounts(3, 2, 2, 1),
      Bravo2: typeCounts(3, 2, 1, 0),
      None: typeCounts(0, 0, 0, 0),
    },
  },
};

function totalsOnlyStats() {
  return {
    flight: { Alpha: 60, Bravo: 40, None: 2 },
    tours: { Alpha: 70, Bravo: 21, None: 2 },
    buses: { Alpha1: 24, Alpha4: 9, Bravo1: 12, None: 2 },
  };
}

async function expandStats(stats, flightId = 'flight-by-type') {
  const user = userEvent.setup();
  render(<FlightStatsSection stats={stats} flightId={flightId} />);
  await user.click(screen.getByText('Flight Statistics'));
  await waitFor(() => {
    expect(screen.getByText('Flight Breakdown')).toBeVisible();
  });
}

function columnNames(table) {
  return within(table)
    .getAllByRole('columnheader')
    .map((cell) => cell.textContent.trim());
}

function breakdownRegion(name) {
  return screen.getByRole('region', { name });
}

function breakdownTable(name) {
  return within(breakdownRegion(name)).getByRole('table', { name });
}

function rowByLabel(table, label) {
  const rowheader = within(table).getByRole('rowheader', { name: label });
  const row = rowheader.closest('tr');
  const cells = within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
  return { row, rowheader, cells };
}

function expectCategoryRow(table, label, expected) {
  const { row, cells } = rowByLabel(table, label);
  const values = expected.showOther
    ? [expected.vets, expected.guardians, expected.crew, expected.other, expected.total]
    : [expected.vets, expected.guardians, expected.crew, expected.total];
  expect(cells).toEqual(values.map((value) => (value === '' ? '' : String(value))));
  const headers = columnNames(table);
  headers.slice(1).forEach((header, index) => {
    if (!header) {
      return;
    }
    const cell = within(row).getAllByRole('cell')[index];
    expect(cell).toHaveStyle({ textAlign: 'right' });
  });
  return row;
}

describe('FlightStatsSection byType counts', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  test('shows Vets, Guardians, Crew, and Total on a compact table in each breakdown', async () => {
    await expandStats(splitStats);

    for (const name of ['Flight Breakdown', 'Tour Breakdown', 'Bus Breakdown']) {
      const table = breakdownTable(name);
      expect(within(table).getByRole('columnheader', { name: 'Vets' })).toHaveClass(
        'MuiTableCell-sizeSmall'
      );
      expect(columnNames(table)).toEqual(['', 'Vets', 'Guardians', 'Crew', 'Total']);
      expect(within(table).queryByRole('columnheader', { name: 'Veterans' })).not.toBeInTheDocument();
      expect(within(table).queryByRole('columnheader', { name: 'Other' })).not.toBeInTheDocument();

      const headerRow = within(table).getAllByRole('row')[0];
      expect(headerRow).toHaveStyle({ backgroundColor: TABLE_HEADER_BACKGROUND });
      expect(within(table).getByRole('columnheader', { name: 'Vets' })).toHaveStyle({
        fontWeight: '600',
        textAlign: 'right',
      });
    }
  });

  test('shows category counts whose Total equals the existing combined number', async () => {
    await expandStats(splitStats);

    const flight = breakdownTable('Flight Breakdown');
    expect(
      within(flight)
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent)
    ).toEqual(['Alpha', 'Bravo', 'None']);
    expectCategoryRow(flight, 'Alpha', { vets: 30, guardians: 22, crew: 8, total: 60 });
    expectCategoryRow(flight, 'Bravo', { vets: 20, guardians: 18, crew: 2, total: 40 });
    expectCategoryRow(flight, 'None', { vets: 1, guardians: 1, crew: 0, total: 2 });

    const tours = breakdownTable('Tour Breakdown');
    expect(
      within(tours)
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent)
    ).toEqual(['Alpha', 'Bravo', 'None']);
    expectCategoryRow(tours, 'Alpha', { vets: 34, guardians: 28, crew: 8, total: 70 });
    expectCategoryRow(tours, 'Bravo', { vets: 10, guardians: 9, crew: 2, total: 21 });
    expectCategoryRow(tours, 'None', { vets: 2, guardians: 1, crew: 1, total: 4 });

    const buses = breakdownTable('Bus Breakdown');
    expect(
      within(buses)
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent)
    ).toEqual(['Alpha1', 'Alpha4', 'Bravo1', 'None']);
    expectCategoryRow(buses, 'Alpha1', { vets: 12, guardians: 8, crew: 4, total: 24 });
    expectCategoryRow(buses, 'Alpha4', { vets: 4, guardians: 3, crew: 2, total: 9 });
    expectCategoryRow(buses, 'Bravo1', { vets: 6, guardians: 5, crew: 1, total: 12 });
    expectCategoryRow(buses, 'None', { vets: 2, guardians: 1, crew: 1, total: 4 });
  });

  test('omits the Other column when every row in that breakdown has Other 0', async () => {
    await expandStats(splitStats);

    expect(
      within(breakdownTable('Flight Breakdown')).queryByRole('columnheader', { name: 'Other' })
    ).not.toBeInTheDocument();
    expect(
      within(breakdownTable('Tour Breakdown')).queryByRole('columnheader', { name: 'Other' })
    ).not.toBeInTheDocument();
    expect(
      within(breakdownTable('Bus Breakdown')).queryByRole('columnheader', { name: 'Other' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Other' })).not.toBeInTheDocument();
  });

  test('shows an Other count only on rows where Other is greater than zero', async () => {
    await expandStats(mixedOtherStats);

    const flight = breakdownTable('Flight Breakdown');
    expect(columnNames(flight)).toEqual(['', 'Vets', 'Guardians', 'Crew', 'Other', 'Total']);
    expectCategoryRow(flight, 'Alpha', { vets: 4, guardians: 3, crew: 2, other: 1, total: 10, showOther: true });
    expectCategoryRow(flight, 'Bravo', { vets: 2, guardians: 2, crew: 1, other: '', total: 5, showOther: true });

    const tours = breakdownTable('Tour Breakdown');
    expect(columnNames(tours)).toEqual(['', 'Vets', 'Guardians', 'Crew', 'Total']);
    expect(within(tours).queryByRole('columnheader', { name: 'Other' })).not.toBeInTheDocument();

    const buses = breakdownTable('Bus Breakdown');
    expect(columnNames(buses)).toEqual(['', 'Vets', 'Guardians', 'Crew', 'Other', 'Total']);
    expectCategoryRow(buses, 'Alpha1', { vets: 3, guardians: 2, crew: 2, other: 1, total: 8, showOther: true });
    expectCategoryRow(buses, 'Bravo2', { vets: 3, guardians: 2, crew: 1, other: '', total: 6, showOther: true });
  });

  test('shows zero for Vets, Guardians, Crew, and Total and leaves a zero Other cell empty', async () => {
    await expandStats(mixedOtherStats);

    const flight = breakdownTable('Flight Breakdown');
    expectCategoryRow(flight, 'None', { vets: 0, guardians: 0, crew: 0, other: '', total: 0, showOther: true });
  });

  test('highlights a None table row in red when its total is greater than zero', async () => {
    await expandStats(splitStats);

    for (const name of ['Flight Breakdown', 'Tour Breakdown', 'Bus Breakdown']) {
      const { row, rowheader } = rowByLabel(breakdownTable(name), 'None');
      const totalCell = within(row).getAllByRole('cell').at(-1);
      expect(row).toHaveStyle({ backgroundColor: NONE_HIGHLIGHT_BACKGROUND });
      expect(rowheader).toHaveStyle({ color: NONE_HIGHLIGHT_COLOR });
      expect(totalCell).toHaveStyle({ color: NONE_HIGHLIGHT_COLOR });
    }
  });

  test('does not highlight a None table row when its total is zero', async () => {
    await expandStats(mixedOtherStats);

    const { row, rowheader } = rowByLabel(breakdownTable('Flight Breakdown'), 'None');
    const totalCell = within(row).getAllByRole('cell').at(-1);
    expect(row).not.toHaveStyle({ backgroundColor: NONE_HIGHLIGHT_BACKGROUND });
    expect(rowheader).not.toHaveStyle({ color: NONE_HIGHLIGHT_COLOR });
    expect(totalCell).not.toHaveStyle({ color: NONE_HIGHLIGHT_COLOR });
  });

  test('keeps the flight and tour tables in the first card and the bus table in the second', async () => {
    await expandStats(splitStats);

    const flightCard = breakdownTable('Flight Breakdown').closest('.MuiCard-root');
    const tourCard = breakdownTable('Tour Breakdown').closest('.MuiCard-root');
    const busCard = breakdownTable('Bus Breakdown').closest('.MuiCard-root');

    expect(flightCard).not.toBeNull();
    expect(flightCard).toBe(tourCard);
    expect(busCard).not.toBe(flightCard);
  });

  test('keeps totals-only rows and the red None highlight when byType is absent', async () => {
    await expandStats(totalsOnlyStats());

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Vets' })).not.toBeInTheDocument();
    expect(screen.getByText('Alpha1')).toBeVisible();
    expect(screen.getByText('60')).toBeVisible();
    expect(screen.getByText('21')).toBeVisible();

    const noneRows = screen.getAllByText('None').map((label) => label.parentElement);
    expect(noneRows).toHaveLength(3);
    for (const row of noneRows) {
      expect(row).toHaveStyle({ backgroundColor: NONE_HIGHLIGHT_BACKGROUND });
      expect(within(row).getByText('2')).toHaveStyle({ color: NONE_HIGHLIGHT_COLOR });
    }
  });

  test('does not highlight None when its total is zero and byType is absent', async () => {
    await expandStats({
      flight: { Alpha: 5, None: 0 },
      tours: { Bravo: 5, None: 0 },
      buses: { Alpha1: 5, None: 0 },
    });

    expect(screen.queryByRole('columnheader', { name: 'Vets' })).not.toBeInTheDocument();
    for (const label of screen.getAllByText('None')) {
      expect(label.parentElement).not.toHaveStyle({ backgroundColor: NONE_HIGHLIGHT_BACKGROUND });
    }
  });

  test('does not add a row that exists only on byType', async () => {
    await expandStats({
      flight: { Alpha: 3 },
      tours: { Alpha: 3 },
      buses: { Alpha1: 3 },
      byType: {
        flight: {
          Alpha: typeCounts(1, 1, 1, 0),
          Extra: typeCounts(9, 0, 0, 0),
        },
        tours: { Alpha: typeCounts(1, 1, 1, 0) },
        buses: { Alpha1: typeCounts(1, 1, 1, 0) },
      },
    });

    expect(screen.queryByText('Extra')).not.toBeInTheDocument();
    expect(screen.getAllByText('Alpha').length).toBeGreaterThan(0);
  });

  test('falls back to totals-only for a breakdown whose byType section is missing', async () => {
    const stats = {
      ...splitStats,
      byType: {
        flight: splitStats.byType.flight,
        buses: splitStats.byType.buses,
      },
    };

    await expandStats(stats);

    expect(columnNames(breakdownTable('Flight Breakdown'))).toEqual(['', 'Vets', 'Guardians', 'Crew', 'Total']);
    expect(columnNames(breakdownTable('Bus Breakdown'))).toContain('Crew');

    const tours = breakdownRegion('Tour Breakdown');
    expect(within(tours).queryByRole('table')).not.toBeInTheDocument();
    expect(within(tours).queryByRole('columnheader', { name: 'Vets' })).not.toBeInTheDocument();
    expect(within(tours).getByText('Alpha')).toBeVisible();
    expect(within(tours).getByText('70')).toBeVisible();
    expect(within(tours).getByText('21')).toBeVisible();
    expect(within(tours).getByText('Bravo')).toBeVisible();
  });

  test('falls back to a totals-only row when that byType key is missing or incomplete', async () => {
    const stats = {
      flight: { Alpha: 60, Bravo: 40, None: 2 },
      tours: { Alpha: 70, Bravo: 21, None: 4 },
      buses: { Alpha1: 24, Alpha4: 9, None: 4 },
      byType: {
        flight: {
          Alpha: typeCounts(30, 22, 8, 0),
          Bravo: typeCounts(20, 18, 2, 0),
        },
        tours: {
          Alpha: typeCounts(34, 28, 8, 0),
          Bravo: { Guardian: 9, Crew: 2, Other: 0 },
          None: typeCounts(2, 1, 1, 0),
        },
        buses: {
          Alpha1: typeCounts(12, 8, 4, 0),
          Alpha4: null,
          None: typeCounts(2, 1, 1, 0),
        },
      },
    };

    await expandStats(stats, 'flight-partial-row');

    const flight = breakdownTable('Flight Breakdown');
    expect(within(flight).getByRole('rowheader', { name: 'Alpha' })).toBeInTheDocument();
    expect(within(flight).getByRole('rowheader', { name: 'Bravo' })).toBeInTheDocument();
    expect(within(flight).queryByRole('rowheader', { name: 'None' })).not.toBeInTheDocument();
    const flightRegion = breakdownRegion('Flight Breakdown');
    const noneLabel = within(flightRegion).getByText('None');
    expect(flight.contains(noneLabel)).toBe(false);
    expect(within(noneLabel.parentElement).getByText('2')).toBeVisible();

    const tours = breakdownTable('Tour Breakdown');
    expect(within(tours).getByRole('rowheader', { name: 'Alpha' })).toBeInTheDocument();
    expect(within(tours).getByRole('rowheader', { name: 'None' })).toBeInTheDocument();
    expect(within(tours).queryByRole('rowheader', { name: 'Bravo' })).not.toBeInTheDocument();
    expect(within(breakdownRegion('Tour Breakdown')).getByText('21')).toBeVisible();

    const buses = breakdownTable('Bus Breakdown');
    expect(within(buses).getByRole('rowheader', { name: 'Alpha1' })).toBeInTheDocument();
    expect(within(buses).getByRole('rowheader', { name: 'None' })).toBeInTheDocument();
    expect(within(buses).queryByRole('rowheader', { name: 'Alpha4' })).not.toBeInTheDocument();
    expect(within(breakdownRegion('Bus Breakdown')).getByText('9')).toBeVisible();
  });

  test('stays on totals-only rows when byType is null', async () => {
    await expandStats({ ...totalsOnlyStats(), byType: null });

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Crew' })).not.toBeInTheDocument();
    expect(screen.getByText('Alpha4')).toBeVisible();
    expect(screen.getByText('12')).toBeVisible();
  });
});
