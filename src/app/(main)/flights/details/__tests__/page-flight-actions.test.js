import React, { Profiler } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { toast } from '@/components/core/toaster';
import { ACTIVITY_PRESET_STORAGE_KEY, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { openFlightPacketPdf } from '@/components/main/reports/flight-packet-pdf';
import { api } from '@/lib/api';

import { openAssignmentsTab } from '../test-fixtures/flight-details-navigation';
import {
  chooseColumns,
  chooseIssuesOnly,
  chooseViewPreset,
  closeRosterFilters,
  openCrewFilterOptions,
  openRosterFilters,
  resetRosterFilters,
  rosterToolbar,
  setCrewFilter,
  setGuardiansFocus,
  setPlaneFilter,
  sortCombobox,
  toggleMissingMailOnly,
  toggleNoGuardian,
  viewButton,
} from '../test-fixtures/roster-toolbar-interaction';

import Page from '../page';

import {
  FlightDetailsPageUnderTest,
  resetFlightDetailsNavigationMock,
  rosterControlParam,
  rosterUrlHas,
  seedRosterControlsInUrl,
} from '@/test/flight-details-navigation-mock';
import { mockViewport } from '../test-fixtures/roster-screen-fixture';

beforeEach(() => {
  mockViewport(1280);
  resetFlightDetailsNavigationMock('flight-214');
});

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-214');
});

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn().mockResolvedValue({
      _id: 'flight-214',
      _rev: '1-rev',
      type: 'Flight',
      name: 'May 2026',
      flight_date: '2026-05-01',
      capacity: 40,
      completed: false,
    }),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    runReport: jest.fn(),
  },
}));

jest.mock('@/components/main/reports/flight-packet-pdf', () => ({
  openFlightPacketPdf: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

// Full-roster integration cases (post-#422 toolbar/filters) can exceed 15s under CI `--maxWorkers=2`.
jest.setTimeout(60000);

function veteran(overrides) {
  return {
    type: 'Veteran',
    bus: 'Alpha1',
    seat: '1A',
    confirmed: true,
    medical_form: true,
    medical_level: 'Level 1',
    nofly: false,
    ...overrides,
  };
}

function guardian(overrides) {
  return {
    type: 'Guardian',
    bus: 'Alpha1',
    seat: '1B',
    confirmed: true,
    medical_form: true,
    training_complete: true,
    training: 'Complete',
    nofly: false,
    ...overrides,
  };
}

const paired = {
  pairId: 'paired',
  busMismatch: false,
  missingPairedPerson: false,
  people: [
    veteran({ id: 'vet-paired', name_first: 'Pat', name_last: 'Paired', mail_call_received: true }),
    guardian({ id: 'grd-paired', name_first: 'Gail', name_last: 'Guardian' }),
  ],
};

const unpaired = {
  pairId: 'unpaired',
  busMismatch: false,
  missingPairedPerson: false,
  people: [veteran({ id: 'vet-unpaired', name_first: 'Uma', name_last: 'Unpaired' })],
};

const noFlyPair = {
  pairId: 'nofly-guardian',
  busMismatch: false,
  missingPairedPerson: false,
  people: [
    veteran({ id: 'vet-dc', name_first: 'Ned', name_last: 'District', mail_call_received: true }),
    guardian({
      id: 'grd-dc',
      name_first: 'Dana',
      name_last: 'District',
      nofly: true,
    }),
  ],
};

const crew = {
  pairId: 'crew',
  busMismatch: false,
  missingPairedPerson: false,
  people: [guardian({ id: 'grd-crew', name_first: 'Casey', name_last: 'Crew' })],
};


function flightDocument({ completed }) {
  return {
    _id: 'flight-214',
    _rev: '1-rev',
    type: 'Flight',
    name: 'May 2026',
    flight_date: '2026-05-01',
    capacity: 40,
    completed,
  };
}

// Detail metadata matches FlightDetailResult: name, date, and capacity only.
// The completed flag lives on the flight document, the same boolean the list uses.
const detailWithoutCompletedFlag = {
  flight: {
    id: 'flight-214',
    name: 'May 2026',
    flight_date: '2026-05-01',
    capacity: 40,
  },
  stats: { flight: {}, tours: {}, buses: {} },
  pairs: [],
};


describe('Flight details header status (issue #242)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlight.mockClear();
    api.getFlightDetails.mockResolvedValue(detailWithoutCompletedFlag);
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 0, guardians: 0, remaining: 40 },
    });
  });

  function headerStatus(name) {
    const title = screen.getByRole('heading', { level: 4, name });
    return title.parentElement;
  }

  test('shows Completed next to the flight name when the flight document is completed', async () => {
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('heading', { level: 4, name: 'May 2026' })).toBeInTheDocument();
    expect(within(headerStatus('May 2026')).getByText('Completed')).toBeInTheDocument();
    expect(within(headerStatus('May 2026')).queryByText('Active')).not.toBeInTheDocument();
    expect(api.getFlight).toHaveBeenCalledWith('flight-214');
  });

  test('shows Active next to the flight name when the flight document is not completed', async () => {
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('heading', { level: 4, name: 'May 2026' })).toBeInTheDocument();
    expect(within(headerStatus('May 2026')).getByText('Active')).toBeInTheDocument();
    expect(within(headerStatus('May 2026')).queryByText('Completed')).not.toBeInTheDocument();
    expect(api.getFlight).toHaveBeenCalledWith('flight-214');
  });
});


describe('Add Veterans from Waitlist on completed flights (issue #257)', () => {
  beforeEach(() => {
    localStorage.clear();
    mockCan.mockImplementation(() => true);
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [paired],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 1,
        guardians: 1,
        veteransConfirmed: 1,
        guardiansConfirmed: 1,
        remaining: 10,
      },
    });
  });

  test('disables the waitlist button when the flight document completed is true', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));

    render(<FlightDetailsPageUnderTest Page={Page} />);
    await openAssignmentsTab(user);

    const button = await screen.findByRole('button', { name: 'Add Veterans from Waitlist' });
    expect(button).toBeDisabled();
    expect(screen.queryByRole('dialog', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
  });

  test('disables the waitlist button when the flight document completed is legacy string true', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: 'true' }));

    render(<FlightDetailsPageUnderTest Page={Page} />);
    await openAssignmentsTab(user);

    const button = await screen.findByRole('button', { name: 'Add Veterans from Waitlist' });
    expect(button).toBeDisabled();
    expect(screen.queryByRole('dialog', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
  });

  test('enables the waitlist button on an open flight and opens the add dialog on click', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));

    render(<FlightDetailsPageUnderTest Page={Page} />);
    await openAssignmentsTab(user);

    const button = await screen.findByRole('button', { name: 'Add Veterans from Waitlist' });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(await screen.findByRole('dialog', { name: 'Add Veterans from Waitlist' })).toBeInTheDocument();
  });

  test('hides the waitlist button for users without flight management permission on a completed flight', async () => {
    mockCan.mockImplementation((permission) => permission === 'records:read' || permission === 'exports:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Pat Paired' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
  });
});


describe('Print guardian list (issue #262)', () => {
  beforeEach(() => {
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [paired],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 1,
        guardians: 1,
        veteransConfirmed: 1,
        guardiansConfirmed: 1,
        remaining: 10,
      },
    });
  });

  test('shows Print guardian list to a records:read user without exports:read', async () => {
    mockCan.mockImplementation((permission) => permission === 'records:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('button', { name: 'Print guardian list' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export flight data' })).not.toBeInTheDocument();
  });

  test('keeps Print guardian list enabled on a completed flight', async () => {
    mockCan.mockImplementation(() => true);
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('button', { name: 'Print guardian list' })).toBeEnabled();
  });

  test('opens the print dialog from the participants actions', async () => {
    const user = userEvent.setup();
    mockCan.mockImplementation(() => true);
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    await user.click(await screen.findByRole('button', { name: 'Print guardian list' }));
    expect(await screen.findByRole('dialog', { name: 'Print guardian list' })).toBeInTheDocument();
  });
});


describe('Flight packet button (issue #306)', () => {
  beforeEach(() => {
    localStorage.clear();
    openFlightPacketPdf.mockClear();
    openFlightPacketPdf.mockResolvedValue(undefined);
    api.runReport.mockReset();
    toast.warning.mockClear();
    toast.error.mockClear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [paired],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 1,
        guardians: 1,
        veteransConfirmed: 1,
        guardiansConfirmed: 1,
        remaining: 10,
      },
    });
  });

  test('shows Flight packet next to Print guardian list for a user with exports:read', async () => {
    mockCan.mockImplementation((permission) => permission === 'records:read' || permission === 'exports:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    const print = await screen.findByRole('button', { name: 'Print guardian list' });
    const packet = screen.getByRole('button', { name: 'Flight packet' });
    expect(packet).toBeEnabled();
    expect(print.compareDocumentPosition(packet) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('hides Flight packet from a user without exports:read', async () => {
    mockCan.mockImplementation((permission) => permission === 'records:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('button', { name: 'Print guardian list' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Flight packet' })).not.toBeInTheDocument();
  });

  test('keeps Flight packet enabled on a completed flight', async () => {
    mockCan.mockImplementation((permission) => permission === 'exports:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('button', { name: 'Flight packet' })).toBeEnabled();
  });

  test('downloads the flight packet PDF for this flight id and toasts warnings', async () => {
    const user = userEvent.setup();
    const result = {
      warnings: ['Alex Example is paired on two buses'],
      sections: [{ id: 'roster:Alpha1' }],
    };
    mockCan.mockImplementation((permission) => permission === 'exports:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));
    api.runReport.mockResolvedValue(result);

    render(<FlightDetailsPageUnderTest Page={Page} />);

    await user.click(await screen.findByRole('button', { name: 'Flight packet' }));

    await waitFor(() => {
      expect(api.runReport).toHaveBeenCalledWith('flight-packet', { flightId: 'flight-214' });
    });
    expect(openFlightPacketPdf).toHaveBeenCalledWith(expect.objectContaining({ result }));
    expect(toast.warning).toHaveBeenCalledWith('Alex Example is paired on two buses');
  });

  test('disables Flight packet while the report request is in flight', async () => {
    const user = userEvent.setup();
    let resolveRun;
    mockCan.mockImplementation((permission) => permission === 'exports:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));
    api.runReport.mockImplementation(() => new Promise((resolve) => {
      resolveRun = resolve;
    }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    const button = await screen.findByRole('button', { name: 'Flight packet' });
    await user.click(button);

    expect(screen.getByRole('button', { name: /preparing/i })).toBeDisabled();
    resolveRun({ warnings: [], sections: [{ id: 'roster:Alpha1' }] });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Flight packet' })).toBeEnabled();
    });
  });

  test('toasts a safe error and does not download when the report request throws', async () => {
    const user = userEvent.setup();
    mockCan.mockImplementation((permission) => permission === 'exports:read');
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));
    api.runReport.mockRejectedValue(new Error('offline: secret detail'));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    await user.click(await screen.findByRole('button', { name: 'Flight packet' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Could not prepare the flight packet. Please try again.');
    });
    expect(openFlightPacketPdf).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalledWith(expect.stringMatching(/secret detail/));
  });
});

const completedRosterPairs = [
  {
    pairId: 'completed-pair',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({
        id: 'vet-done',
        name_first: 'Vic',
        name_last: 'Done',
        bus: 'Alpha1',
        seat: '1A',
        assigned_to: 'Karyn',
        apparel_shirt_size: 'L',
        apparel_jacket_size: 'L',
        apparel_notes: 'Tall',
        name_middle: 'Alan',
        phone_mbl: '414-555-0101',
        mail_call_received: true,
        mail_call_adopt: false,
      }),
      guardian({
        id: 'grd-done',
        name_first: 'Gina',
        name_last: 'Done',
        bus: 'Alpha1',
        seat: '1B',
        assigned_to: 'Karyn',
        apparel_shirt_size: 'M',
        apparel_jacket_size: 'M',
        apparel_notes: 'Exchange',
        name_middle: 'Marie',
        phone_mbl: '414-555-0102',
        training: 'Main',
        training_complete: true,
        flight_training_notes: 'Bring forms',
        flight_waiver: true,
        flight_training_see_doc: false,
      }),
    ],
  },
  {
    pairId: 'completed-unpaired',
    busMismatch: false,
    missingPairedPerson: true,
    people: [
      veteran({
        id: 'vet-solo',
        name_first: 'Uma',
        name_last: 'Solo',
        bus: 'Alpha2',
        seat: '2A',
        assigned_to: 'Karyn',
        apparel_shirt_size: 'S',
        apparel_jacket_size: 'S',
        apparel_notes: '',
        name_middle: 'Lee',
        phone_mbl: '414-555-0199',
      }),
    ],
  },
];

function rosterColumnCell(row, label) {
  const table = row.closest('table');
  const headers = within(table).getAllByRole('columnheader');
  const columnIndex = headers.findIndex((header) => header.textContent.trim() === label);
  if (columnIndex < 0) {
    throw new Error(`Roster column "${label}" was not found`);
  }
  return within(row).getAllByRole('cell')[columnIndex];
}


describe('Completed flight roster edits (issue #286)', () => {
  beforeEach(() => {
    localStorage.clear();
    mockCan.mockImplementation(() => true);
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: completedRosterPairs,
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 2,
        guardians: 1,
        veteransConfirmed: 2,
        guardiansConfirmed: 1,
        remaining: 10,
      },
    });
  });

  test('disables inline edits in every column layout and keeps view, sort, filter, and print', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Vic Done' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gina Done' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Solo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(viewButton('Ops')).toBeEnabled();
    expect(sortCombobox()).toBeEnabled();
    expect(screen.getByPlaceholderText('Search name, phone…')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Print guardian list' })).toBeEnabled();

    const vicRow = () => screen.getByRole('link', { name: 'Vic Done' }).closest('tr');
    const ginaRow = () => screen.getByRole('link', { name: 'Gina Done' }).closest('tr');

    expect(within(vicRow()).getByText('1A')).toBeInTheDocument();
    expect(within(vicRow()).getByText('Alpha Red')).toBeInTheDocument();
    expect(within(vicRow()).queryByRole('button', { name: /Seat for Vic Done/ })).not.toBeInTheDocument();
    expect(within(vicRow()).queryByRole('combobox', { name: 'Bus for Vic Done' })).not.toBeInTheDocument();
    expect(within(ginaRow()).getByText('1B')).toBeInTheDocument();
    expect(within(ginaRow()).queryByRole('button', { name: /Seat for Gina Done/ })).not.toBeInTheDocument();

    await user.click(sortCombobox());
    await user.click(await screen.findByRole('option', { name: 'Seat' }));
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(screen.getByRole('link', { name: 'Vic Done' })).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Search name, phone…'), 'Solo');
    expect(screen.getByRole('link', { name: 'Uma Solo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Vic Done' })).not.toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText('Search name, phone…'));
    expect(await screen.findByRole('link', { name: 'Vic Done' })).toBeInTheDocument();

    await chooseColumns(user, 'Caller');
    expect(within(vicRow()).getByText('Karyn')).toBeInTheDocument();
    expect(within(vicRow()).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(vicRow()).queryByRole('button', { name: /Assigned to for Vic Done/ })).not.toBeInTheDocument();

    await chooseColumns(user, 'Medical');
    expect(screen.getByRole('columnheader', { name: 'Med Notes / Med Experience' })).toBeInTheDocument();
    const medicalTable = screen.getByRole('table');
    expect(within(medicalTable).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(medicalTable).queryAllByRole('combobox')).toHaveLength(0);
    expect(within(medicalTable).queryAllByRole('checkbox')).toHaveLength(0);

    await chooseColumns(user, 'Apparel');
    const apparelTable = screen.getByRole('table');
    expect(within(apparelTable).getByText('Tall')).toBeInTheDocument();
    expect(within(apparelTable).getByText('Exchange')).toBeInTheDocument();
    expect(within(apparelTable).queryByRole('textbox', { name: 'Apparel notes' })).not.toBeInTheDocument();
    expect(within(apparelTable).queryByRole('combobox', { name: 'Shirt size' })).not.toBeInTheDocument();
    expect(within(apparelTable).queryByRole('combobox', { name: 'Jacket size' })).not.toBeInTheDocument();
    expect(within(apparelTable).queryByRole('button', { name: /Shirt size for/ })).not.toBeInTheDocument();

    await chooseColumns(user, 'Training');
    expect(viewButton('Training')).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('listbox', { name: 'Training check-in queue' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Not trained \(\d+\)/ }));
    expect(screen.getByRole('textbox', { name: 'Middle name' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Mobile' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Training Notes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Trained \(/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Waiver Signed' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Check in & Next/ })).toBeDisabled();
    expect(
      within(screen.getByRole('listbox', { name: 'Training check-in queue' })).queryByRole('link', {
        name: 'Vic Done',
      })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Training check-in queue' })).toHaveTextContent('Gina Done');
  });

  test('disables roster edits when the flight document completed flag is the legacy string true', async () => {
    api.getFlight.mockResolvedValue(flightDocument({ completed: 'true' }));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Vic Done' })).toBeInTheDocument();
    const vicRow = screen.getByRole('link', { name: 'Vic Done' }).closest('tr');
    expect(within(vicRow).getByText('1A')).toBeInTheDocument();
    expect(within(vicRow).queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Print guardian list' })).toBeEnabled();
  });
});
