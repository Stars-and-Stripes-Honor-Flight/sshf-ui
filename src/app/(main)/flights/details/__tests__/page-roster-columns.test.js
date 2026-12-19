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


const trainingDetails = {
  flight: {
    name: 'Oct 2026',
    completed: false,
    flight_date: '2026-10-10',
    capacity: 40,
  },
  stats: {
    flight: { Alpha: 2, Bravo: 0, None: 0 },
    tours: { Alpha: 2, Bravo: 0, None: 0 },
    buses: { Alpha2: 2 },
  },
  pairs: [
    {
      pairId: 'main-pair',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({
          id: 'vet-main',
          name_first: 'Dawn',
          name_last: 'Brust',
          name_middle: 'M',
          phone_mbl: '414-111-1111',
          birth_date: '1945-01-02',
        }),
        guardian({
          id: 'grd-main',
          name_first: 'Gail',
          name_last: 'Main',
          name_middle: 'Marie',
          phone_mbl: '414-327-5999',
          birth_date: '1969-05-07',
          training: 'Main',
          training_complete: false,
          flight_training_notes: 'Passport later',
          flight_waiver: true,
          flight_training_see_doc: true,
        }),
      ],
    },
    {
      pairId: 'web-pair',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({ id: 'vet-web', name_first: 'Wes', name_last: 'Webber' }),
        guardian({
          id: 'grd-web',
          name_first: 'Wendy',
          name_last: 'Web',
          training: 'Web',
          training_complete: true,
          flight_training_notes: '',
          flight_waiver: false,
          flight_training_see_doc: false,
        }),
      ],
    },
    {
      pairId: 'solo',
      busMismatch: false,
      missingPairedPerson: false,
      people: [veteran({ id: 'vet-solo', name_first: 'Uma', name_last: 'Unpaired' })],
    },
  ],
};

function rosterColumnCell(row, label) {
  const table = row.closest('table');
  const headers = within(table).getAllByRole('columnheader');
  const columnIndex = headers.findIndex((header) => header.textContent.trim() === label);
  if (columnIndex < 0) {
    throw new Error(`Roster column "${label}" was not found`);
  }
  return within(row).getAllByRole('cell')[columnIndex];
}


describe('Flight details roster — training checkboxes (issue #277)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue(trainingDetails);
    api.getFlightAssignments.mockResolvedValue({
      veterans: [],
      guardians: [],
      counts: { veterans: 0, guardians: 0 },
    });
    api.updateGuardianWaiver = jest.fn().mockResolvedValue({ ok: true });
    api.updateGuardianTrainingSeeDoc = jest.fn().mockResolvedValue({ ok: true });
    api.updateVeteranMailCallReceived = jest.fn().mockResolvedValue({ ok: true });
    api.updateVeteranMailCallAdopt = jest.fn().mockResolvedValue({ ok: true });
    api.getVeteran = jest.fn();
    api.getGuardian = jest.fn().mockResolvedValue({
      _id: 'grd-main',
      _rev: '3-rev',
      type: 'Guardian',
      name: { first: 'Gail', last: 'Main', middle: 'Marie' },
      address: { phone_mbl: '414-327-5999' },
      flight: { training: 'Main', waiver: true, training_see_doc: true },
    });
    api.updateVeteran = jest.fn();
    api.updateGuardian = jest.fn().mockResolvedValue({ ok: true });
  });

  async function openMailCallPreset(user) {
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    await chooseViewPreset(user, 'Mail Call');
  }

  test('saves mail call flags through dedicated PATCH endpoints and guardian waiver via batched check-in', async () => {
    const user = userEvent.setup();
    await openMailCallPreset(user);

    const dawnRow = screen.getByRole('link', { name: 'Dawn Brust' }).closest('tr');
    await user.click(within(dawnRow).getByRole('button', { name: 'Mail call received' }));
    await user.click(within(dawnRow).getByRole('button', { name: 'Mail call adopt' }));

    await waitFor(() => {
      expect(api.updateVeteranMailCallReceived).toHaveBeenCalledWith('vet-main', true);
      expect(api.updateVeteranMailCallAdopt).toHaveBeenCalledWith('vet-main', true);
    });

    await chooseViewPreset(user, 'Training');
    await screen.findByRole('textbox', { name: 'Search guardians' });
    await user.click(screen.getByRole('button', { name: 'Waiver Signed' }));
    await user.click(screen.getByRole('button', { name: 'See Medical' }));
    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));

    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-main',
        expect.objectContaining({
          flight: expect.objectContaining({ waiver: false, training_see_doc: false }),
        })
      );
      expect(api.updateGuardian.mock.calls[0][1].flight_waiver).toBeUndefined();
    });
    expect(api.updateGuardianWaiver).not.toHaveBeenCalled();
    expect(api.updateGuardianTrainingSeeDoc).not.toHaveBeenCalled();
  });
});


describe('Flight details roster — apparel notes (issue #275)', () => {
  const apparelDetails = {
    flight: {
      name: 'Oct 2026',
      completed: false,
      flight_date: '2026-10-10',
      capacity: 40,
    },
    stats: {
      flight: { Alpha: 2, Bravo: 0, None: 0 },
      tours: { Alpha: 2, Bravo: 0, None: 0 },
      buses: { Alpha2: 2 },
    },
    pairs: [
      {
        pairId: 'apparel-pair',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          veteran({
            id: 'vet-apparel',
            name_first: 'Vic',
            name_last: 'Veteran',
            apparel_shirt_size: 'L',
            apparel_jacket_size: 'L',
            apparel_notes: 'Needs tall sizes',
          }),
          guardian({
            id: 'grd-apparel',
            name_first: 'Gina',
            name_last: 'Guardian',
            apparel_shirt_size: 'M',
            apparel_jacket_size: 'M',
            apparel_notes: 'Exchange jacket',
          }),
        ],
      },
    ],
  };

  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue(apparelDetails);
    api.getFlightAssignments.mockResolvedValue({
      veterans: [],
      guardians: [],
      counts: { veterans: 0, guardians: 0 },
    });
    api.updateVeteranApparelNotes = jest.fn().mockResolvedValue({ ok: true });
    api.updateGuardianApparelNotes = jest.fn().mockResolvedValue({ ok: true });
    api.updateVeteranApparelShirtSize = jest.fn().mockResolvedValue({ ok: true });
    api.updateGuardianApparelShirtSize = jest.fn().mockResolvedValue({ ok: true });
    api.updateVeteranApparelJacketSize = jest.fn().mockResolvedValue({ ok: true });
    api.updateGuardianApparelJacketSize = jest.fn().mockResolvedValue({ ok: true });
    api.getVeteran = jest.fn();
    api.getGuardian = jest.fn();
    api.updateVeteran = jest.fn();
    api.updateGuardian = jest.fn();
  });

  async function openApparelPreset(user) {
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Vic Veteran' })).toBeInTheDocument();
    await chooseViewPreset(user, 'Apparel');
    expect(screen.getByRole('columnheader', { name: 'Notes' })).toBeInTheDocument();
  }

  test('saves apparel shirt and jacket sizes through dedicated PATCH endpoints', async () => {
    const user = userEvent.setup();
    await openApparelPreset(user);

    const veteranRow = screen.getByRole('link', { name: 'Vic Veteran' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Shirt size for Vic Veteran: L' }));
    await user.click(await screen.findByRole('option', { name: 'XL' }));

    const guardianRow = screen.getByRole('link', { name: 'Gina Guardian' }).closest('tr');
    await user.click(within(guardianRow).getByRole('button', { name: 'Jacket size for Gina Guardian: M' }));
    await user.click(await screen.findByRole('option', { name: '2XL' }));

    await waitFor(() => {
      expect(api.updateVeteranApparelShirtSize).toHaveBeenCalledWith('vet-apparel', 'XL');
      expect(api.updateGuardianApparelJacketSize).toHaveBeenCalledWith('grd-apparel', '2XL');
    });
    expect(api.getVeteran).not.toHaveBeenCalled();
    expect(api.getGuardian).not.toHaveBeenCalled();
    expect(api.updateVeteran).not.toHaveBeenCalled();
    expect(api.updateGuardian).not.toHaveBeenCalled();
  });

  test('saves veteran and guardian apparel notes through dedicated PATCH endpoints', async () => {
    const user = userEvent.setup();
    await openApparelPreset(user);

    const veteranRow = screen.getByRole('link', { name: 'Vic Veteran' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Apparel notes for Vic Veteran: Needs tall sizes' }));
    const veteranNotes = within(veteranRow).getByRole('textbox', { name: 'Apparel notes' });
    expect(veteranNotes.tagName).toBe('TEXTAREA');
    await user.clear(veteranNotes);
    await user.type(veteranNotes, 'Ordered 10/21');
    await user.tab();

    const guardianRow = screen.getByRole('link', { name: 'Gina Guardian' }).closest('tr');
    await user.click(within(guardianRow).getByRole('button', { name: 'Apparel notes for Gina Guardian: Exchange jacket' }));
    const guardianNotes = within(guardianRow).getByRole('textbox', { name: 'Apparel notes' });
    await user.clear(guardianNotes);
    await user.type(guardianNotes, 'Shipped 10/22');
    await user.tab();

    await waitFor(() => {
      expect(api.updateVeteranApparelNotes).toHaveBeenCalledWith('vet-apparel', 'Ordered 10/21');
      expect(api.updateGuardianApparelNotes).toHaveBeenCalledWith('grd-apparel', 'Shipped 10/22');
    });
    expect(api.getVeteran).not.toHaveBeenCalled();
    expect(api.getGuardian).not.toHaveBeenCalled();
    expect(api.updateVeteran).not.toHaveBeenCalled();
    expect(api.updateGuardian).not.toHaveBeenCalled();
  });
});

function flightDetails(pairs) {
  return {
    flight: {
      name: 'May 2026',
      completed: false,
      flight_date: '2026-05-01',
      capacity: 40,
    },
    stats: {
      flight: { Alpha: 2, Bravo: 2, None: 0 },
      tours: { Alpha: 2, Bravo: 2, None: 0 },
      buses: { Alpha1: 1, Bravo1: 1, Bravo2: 1, None: 1 },
    },
    pairs,
  };
}

const busMismatchPairs = [
  {
    pairId: 'pair-alpha',
    busMismatch: true,
    missingPairedPerson: false,
    people: [
      veteran({ id: 'vet-alpha', name_first: 'Vic', name_last: 'Alpha', bus: 'Alpha1' }),
      guardian({ id: 'grd-bravo', name_first: 'Gina', name_last: 'Bravo', bus: 'Bravo2' }),
    ],
  },
  {
    pairId: 'pair-none',
    busMismatch: true,
    missingPairedPerson: false,
    people: [
      veteran({ id: 'vet-none', name_first: 'Ned', name_last: 'None', bus: 'None' }),
      guardian({ id: 'grd-bravo1', name_first: 'Bea', name_last: 'Bravo', bus: 'Bravo1' }),
    ],
  },
];

const fixedBusPairs = [
  {
    pairId: 'pair-alpha',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({ id: 'vet-alpha', name_first: 'Vic', name_last: 'Alpha', bus: 'Alpha1' }),
      guardian({ id: 'grd-bravo', name_first: 'Gina', name_last: 'Bravo', bus: 'Alpha1' }),
    ],
  },
  {
    pairId: 'pair-none',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({ id: 'vet-none', name_first: 'Ned', name_last: 'None', bus: 'Bravo1' }),
      guardian({ id: 'grd-bravo1', name_first: 'Bea', name_last: 'Bravo', bus: 'Bravo1' }),
    ],
  },
];

describe('Flight details — fix bus mismatches', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    toast.success.mockClear();
    toast.error.mockClear();
    api.getFlightDetails.mockResolvedValue(flightDetails(busMismatchPairs));
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 2,
        guardians: 2,
        veteransConfirmed: 2,
        guardiansConfirmed: 2,
        remaining: 10,
      },
    });
    api.getVeteran = jest.fn(async (id) => ({
      _id: id,
      _rev: '5-rev',
      type: 'Veteran',
      name: { first: 'Ned', last: 'None' },
      flight: { id: 'flight-214', bus: 'None' },
    }));
    api.getGuardian = jest.fn(async (id) => ({
      _id: id,
      _rev: '3-rev',
      type: 'Guardian',
      name: { first: 'Gina', last: 'Bravo' },
      flight: { id: 'flight-214', bus: id === 'grd-bravo' ? 'Bravo2' : 'Bravo1' },
    }));
    api.updateVeteran = jest.fn().mockResolvedValue({ ok: true });
    api.updateGuardian = jest.fn().mockResolvedValue({ ok: true });
    api.fixBusMismatches = jest.fn();
  });

  async function openFixDialog(user) {
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Vic Alpha' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Assignments & Bus Check/ }));
    await user.click(screen.getByRole('button', { name: 'Fix Bus Mismatches' }));
    expect(await screen.findByRole('heading', { name: 'Fix Bus Mismatches' })).toBeInTheDocument();
  }

  test('updates each changed person through the roster bus edit and refreshes the roster', async () => {
    const user = userEvent.setup();
    await openFixDialog(user);

    expect(screen.getByText('Bravo2 → Alpha1')).toBeInTheDocument();
    expect(screen.getByText('None → Bravo1')).toBeInTheDocument();

    const detailsCallsBefore = api.getFlightDetails.mock.calls.length;
    const assignmentCallsBefore = api.getFlightAssignments.mock.calls.length;
    const flightCallsBefore = api.getFlight.mock.calls.length;
    api.getFlightDetails.mockResolvedValue(flightDetails(fixedBusPairs));

    await user.click(screen.getByRole('button', { name: 'Apply Fixes' }));

    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-bravo',
        expect.objectContaining({
          _rev: '3-rev',
          type: 'Guardian',
          flight: expect.objectContaining({ id: 'flight-214', bus: 'Alpha1' }),
        })
      );
    });
    expect(api.getGuardian).toHaveBeenCalledWith('grd-bravo');
    expect(api.updateVeteran).toHaveBeenCalledWith(
      'vet-none',
      expect.objectContaining({
        _rev: '5-rev',
        type: 'Veteran',
        flight: expect.objectContaining({ id: 'flight-214', bus: 'Bravo1' }),
      })
    );
    expect(api.getVeteran).toHaveBeenCalledWith('vet-none');
    expect(api.updateVeteran).toHaveBeenCalledTimes(1);
    expect(api.updateGuardian).toHaveBeenCalledTimes(1);
    expect(api.getVeteran).not.toHaveBeenCalledWith('vet-alpha');
    expect(api.getGuardian).not.toHaveBeenCalledWith('grd-bravo1');
    expect(api.fixBusMismatches).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(api.getFlightDetails.mock.calls.length).toBe(detailsCallsBefore + 1);
      expect(api.getFlightAssignments.mock.calls.length).toBe(assignmentCallsBefore + 1);
    });
    expect(api.getFlight).toHaveBeenCalledTimes(flightCallsBefore);
    expect(api.getFlightDetails).toHaveBeenLastCalledWith('flight-214');
    expect(api.getFlightAssignments).toHaveBeenLastCalledWith('flight-214');
    expect(toast.success).toHaveBeenCalledWith('Bus mismatches fixed successfully');
    expect(screen.queryByRole('button', { name: 'Fix Bus Mismatches', hidden: true })).not.toBeInTheDocument();
  });

  test('shows an error toast and leaves the roster unchanged when a bus update fails', async () => {
    const user = userEvent.setup();
    api.updateGuardian.mockRejectedValue(new Error('Invalid bus'));
    await openFixDialog(user);

    const detailsCallsBefore = api.getFlightDetails.mock.calls.length;

    await user.click(screen.getByRole('button', { name: 'Apply Fixes' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to apply bus mismatch fixes. Please try again later.');
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(api.getFlightDetails.mock.calls.length).toBe(detailsCallsBefore);
    expect(screen.getByRole('button', { name: 'Apply Fixes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fix Bus Mismatches', hidden: true })).toBeInTheDocument();
  });
});


describe('Flight details roster — Med Exp. Ops column (issue #260)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        completed: false,
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [
        {
          pairId: 'pair-a',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            veteran({ id: 'vet-a', name_first: 'Ann', name_last: 'Alpha', group: 'Alpha' }),
            guardian({
              id: 'grd-a',
              name_first: 'Gina',
              name_last: 'Alpha',
              med_exprnc: 'Nurse',
              crew: { crew_position: 'Bus Captain', comms_username: 'cap' },
            }),
          ],
        },
        {
          pairId: 'pair-b',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            veteran({ id: 'vet-b', name_first: 'Bob', name_last: 'Beta' }),
            guardian({ id: 'grd-b', name_first: 'Glen', name_last: 'Beta', med_exprnc: 'false' }),
          ],
        },
      ],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 2, guardians: 2, remaining: 10 },
    });
  });

  test('shows Flight Group and Crew columns instead of Flt Grp / Med Exp', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Group' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Crew' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Flt Grp / Med Exp' })).not.toBeInTheDocument();
    expect(screen.queryByText('Nurse')).not.toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent.trim());
    const groupIndex = headers.indexOf('Group');
    const crewIndex = headers.indexOf('Crew');
    const annRow = screen.getByRole('link', { name: 'Ann Alpha' }).closest('tr');
    const ginaRow = screen.getByRole('link', { name: 'Gina Alpha' }).closest('tr');
    const glenRow = screen.getByRole('link', { name: 'Glen Beta' }).closest('tr');

    expect(within(annRow).getAllByRole('cell')[groupIndex]).toHaveTextContent('Alpha');
    expect(within(annRow).getAllByRole('cell')[crewIndex]).toHaveTextContent('—');
    expect(within(ginaRow).getAllByRole('cell')[crewIndex]).toHaveTextContent('Bus Captain');
    expect(within(ginaRow).getAllByRole('cell')[crewIndex]).not.toHaveTextContent('cap');
    expect(within(glenRow).getAllByRole('cell')[crewIndex]).toHaveTextContent('—');

    await user.click(within(annRow).getByRole('button', { name: 'expand row' }));
    expect(screen.getByText('Med Exp.')).toBeInTheDocument();
    expect(screen.getByText('Nurse')).toBeInTheDocument();
  });

  test('offers Med Exp. sort and persists the selection', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();

    await user.click(sortCombobox());
    await user.click(await screen.findByRole('option', { name: 'Med Exp.' }));

    await waitFor(() => {
      expect(rosterControlParam('sort')).toBe('medExprnc');
    });
  });

  test('loads persisted Med Exp. sort from storage', async () => {
    localStorage.setItem(
      'sshf.flightRosterControls.v1.flight-214',
      JSON.stringify({
        version: 1,
        sortBy: 'medExprnc',
        nameFilter: '',
        statusFilter: 'all',
        busFilter: 'all',
        assignedCallerFilter: 'all',
      })
    );

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();
    expect(sortCombobox()).toHaveTextContent('Med Exp.');
  });
});


describe('Flight details roster — Med Lvl column (issue #264)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        completed: false,
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [
        {
          pairId: 'pair-a',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            veteran({
              id: 'vet-a',
              name_first: 'Ann',
              name_last: 'Alpha',
              med_limits: '[2/3] Uses walker',
              medical_level: 'Level 1',
            }),
            guardian({
              id: 'grd-a',
              name_first: 'Gina',
              name_last: 'Alpha',
              medical_level: 'C',
            }),
          ],
        },
      ],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 1, guardians: 1, remaining: 10 },
    });
  });

  test('shows Med Lvl on veteran and guardian rows in the Ops layout', async () => {
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();
    expect(screen.getByText('Med Lvl')).toBeInTheDocument();

    const annRow = screen.getByRole('link', { name: 'Ann Alpha' }).closest('tr');
    expect(within(annRow).getByText('[2/3]')).toBeInTheDocument();
    expect(within(annRow).queryByText('Level 1')).not.toBeInTheDocument();
    expect(within(annRow).queryByText(/Uses walker/)).not.toBeInTheDocument();

    const ginaRow = screen.getByRole('link', { name: 'Gina Alpha' }).closest('tr');
    expect(within(ginaRow).getByText('C')).toBeInTheDocument();
  });

  test('does not add a Med Lvl sort option', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();
    await user.click(sortCombobox());

    expect(screen.queryByRole('option', { name: 'Med Lvl' })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Med Exp.' })).toBeInTheDocument();
  });

  test('Medical layout still uses Med Notes / Med Experience', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();
    await chooseViewPreset(user, 'Medical');

    expect(screen.getByText('Med Notes / Med Experience')).toBeInTheDocument();
    expect(screen.queryByText('Med Lvl')).not.toBeInTheDocument();
  });
});

describe('Flight details permission gating', () => {
  beforeEach(() => {
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        completed: false,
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

  test('shows write and flight-management actions when those permissions are granted', async () => {
    mockCan.mockImplementation(() => true);
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(
      await screen.findByRole('button', { name: 'Add Veterans from Waitlist', hidden: true })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export flight data' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat for Pat Paired: 1A' })).toBeEnabled();
  });

  test('hides FULL-only actions and disables roster edits for a READ user', async () => {
    mockCan.mockImplementation((permission) => permission === 'records:read' || permission === 'exports:read');
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Pat Paired' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export flight data' })).toBeInTheDocument();
    expect(screen.getByText('1A')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Seat for Pat Paired/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
  });
});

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


describe('Flight details column layout persistence (issue #286)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));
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

  test('mounting does not overwrite a saved column layout with the default', async () => {
    const user = userEvent.setup();
    localStorage.setItem(ACTIVITY_PRESET_STORAGE_KEY, ACTIVITY_PRESETS.APPAREL);

    render(
      <React.StrictMode>
        <Page />
      </React.StrictMode>
    );

    expect(await screen.findByRole('link', { name: 'Pat Paired' })).toBeInTheDocument();
    expect(viewButton('Apparel')).toHaveAttribute('aria-pressed', 'true');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.APPAREL);

    await chooseViewPreset(user, 'Caller');
    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.CALLER);
    });
  });
});

function mailCallDetails() {
  return {
    flight: {
      name: 'May 2026',
      completed: false,
      flight_date: '2026-05-01',
      capacity: 40,
    },
    stats: {
      flight: { Alpha: 3, Bravo: 0, None: 0 },
      tours: { Alpha: 3, Bravo: 0, None: 0 },
      buses: { Alpha1: 3 },
    },
    pairs: [
      {
        pairId: 'missing',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          veteran({
            id: 'vet-zeta',
            name_first: 'Zoe',
            name_last: 'Zeta',
            mail_call_received: false,
            mail_call_adopt: false,
            mail_call_notes: 'Call Tuesday',
          }),
          guardian({
            id: 'grd-zeta',
            name_first: 'Gary',
            name_last: 'Zeta',
            training: 'Main',
            training_complete: true,
          }),
        ],
      },
      {
        pairId: 'received',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          veteran({
            id: 'vet-apple',
            name_first: 'Ann',
            name_last: 'Apple',
            mail_call_received: true,
            mail_call_adopt: true,
            mail_call_notes: 'Delivered',
          }),
          guardian({
            id: 'grd-apple',
            name_first: 'Gail',
            name_last: 'Apple',
            training: 'Main',
            training_complete: true,
          }),
        ],
      },
      {
        pairId: 'crew',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          guardian({
            id: 'grd-crew',
            name_first: 'Casey',
            name_last: 'Crew',
            training: 'Main',
            training_complete: true,
          }),
        ],
      },
      {
        pairId: 'solo',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          veteran({
            id: 'vet-solo',
            name_first: 'Uma',
            name_last: 'Solo',
            mail_call_received: false,
          }),
        ],
      },
    ],
  };
}


describe('Flight details roster — mail call layout (issue #284)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    toast.success.mockClear();
    toast.error.mockClear();
    api.getFlight.mockResolvedValue(flightDocument({ completed: false }));
    api.getFlightDetails.mockResolvedValue(mailCallDetails());
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 3,
        guardians: 3,
        veteransConfirmed: 3,
        guardiansConfirmed: 3,
        remaining: 10,
      },
    });
    api.updateVeteranMailCallReceived = jest.fn().mockResolvedValue({ ok: true });
    api.updateVeteranMailCallAdopt = jest.fn().mockResolvedValue({ ok: true });
    api.updateVeteranMailCallNotes = jest.fn().mockResolvedValue({ ok: true });
    api.getVeteran = jest.fn();
    api.getGuardian = jest.fn();
    api.updateVeteran = jest.fn();
    api.updateGuardian = jest.fn();
  });

  async function openMailCall(user) {
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    await chooseColumns(user, 'Mail Call');
  }

  test('shows the Mail Call layout and remembers it', async () => {
    const user = userEvent.setup();
    await openMailCall(user);

    expect(screen.getByRole('columnheader', { name: /^Mail Rcvd$/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /^Mail Adopt$/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /^Mail Call Notes$/ })).toBeInTheDocument();
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(rosterControlParam('view')).toBe('mailcall');

    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    expect(within(zoeRow).getByRole('button', { name: 'Mail call received' })).toBeEnabled();
    expect(within(zoeRow).getByRole('button', { name: 'Mail call received' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(within(zoeRow).getByRole('button', { name: 'Mail call adopt' })).toBeEnabled();
    expect(within(zoeRow).getByRole('button', { name: 'Mail call notes for Zoe Zeta: Call Tuesday' })).toBeInTheDocument();

    expect(screen.queryByRole('link', { name: 'Gary Zeta' })).not.toBeInTheDocument();
    const mailContext = screen.getByRole('region', { name: 'Mail Call view filters' });
    expect(within(mailContext).getByRole('button', { name: 'Veterans focus' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await user.click(within(mailContext).getByRole('button', { name: 'Veterans focus' }));
    const garyRow = screen.getByRole('link', { name: 'Gary Zeta' }).closest('tr');
    expect(within(garyRow).queryByRole('button', { name: 'Mail call received' })).not.toBeInTheDocument();
    expect(within(garyRow).queryByRole('textbox')).not.toBeInTheDocument();
    for (const label of ['Mail Rcvd', 'Mail Adopt', 'Mail Call Notes']) {
      const cell = rosterColumnCell(garyRow, label);
      expect(cell).toHaveTextContent('—');
      expect(within(cell).queryByRole('button', { name: 'Mail call received' })).not.toBeInTheDocument();
      expect(within(cell).queryByRole('textbox')).not.toBeInTheDocument();
    }
  });

  test('restores the Mail Call layout after leaving the flight', async () => {
    localStorage.setItem(ACTIVITY_PRESET_STORAGE_KEY, 'mailcall');

    render(
      <React.StrictMode>
        <Page />
      </React.StrictMode>
    );

    expect(await screen.findByRole('columnheader', { name: /^Mail Rcvd$/ })).toBeInTheDocument();
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(rosterControlParam('view')).toBe('mailcall');
  });

  test('saves received and adopt through the training PATCH methods, once each, and refreshes', async () => {
    const user = userEvent.setup();
    await openMailCall(user);

    const detailsBefore = api.getFlightDetails.mock.calls.length;
    const assignmentsBefore = api.getFlightAssignments.mock.calls.length;
    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    await user.click(within(zoeRow).getByRole('button', { name: 'Mail call received' }));

    await waitFor(() => {
      expect(api.updateVeteranMailCallReceived).toHaveBeenCalledWith('vet-zeta', true);
      expect(api.getFlightDetails).toHaveBeenCalledTimes(detailsBefore + 1);
      expect(api.getFlightAssignments).toHaveBeenCalledTimes(assignmentsBefore + 1);
    });
    expect(toast.success.mock.calls.filter(([message]) => message === 'Mail call received updated')).toHaveLength(1);

    await user.click(within(zoeRow).getByRole('button', { name: 'Mail call adopt' }));

    await waitFor(() => {
      expect(api.updateVeteranMailCallAdopt).toHaveBeenCalledWith('vet-zeta', true);
      expect(api.getFlightDetails).toHaveBeenCalledTimes(detailsBefore + 2);
      expect(api.getFlightAssignments).toHaveBeenCalledTimes(assignmentsBefore + 2);
    });
    expect(toast.success.mock.calls.filter(([message]) => message === 'Mail call adoption updated')).toHaveLength(1);
    expect(api.getVeteran).not.toHaveBeenCalled();
    expect(api.updateVeteran).not.toHaveBeenCalled();
    expect(api.getGuardian).not.toHaveBeenCalled();
    expect(api.updateGuardian).not.toHaveBeenCalled();
  });

  test('checking Mail Rcvd clears Vet Missing Mail and drops the pair from Issues Only', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();

    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    expect(within(zoeRow).getByText('Vet Missing Mail')).toBeInTheDocument();

    await chooseColumns(user, 'Mail Call');
    const refreshed = mailCallDetails();
    refreshed.pairs[0].people[0].mail_call_received = true;
    api.getFlightDetails.mockResolvedValue(refreshed);

    const receivedRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    await user.click(within(receivedRow).getByRole('button', { name: 'Mail call received' }));

    await waitFor(() => {
      expect(api.updateVeteranMailCallReceived).toHaveBeenCalledWith('vet-zeta', true);
    });

    await chooseColumns(user, 'Ops');
    const updatedRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    expect(within(updatedRow).queryByText('Vet Missing Mail')).not.toBeInTheDocument();
    expect(within(updatedRow).getByText('Ready')).toBeInTheDocument();

    await chooseIssuesOnly(user);
    expect(screen.queryByRole('link', { name: 'Zoe Zeta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gary Zeta' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Solo' })).toBeInTheDocument();
  });

  test('checking Mail Rcvd shows exactly one success toast', async () => {
    const user = userEvent.setup();
    await openMailCall(user);
    toast.success.mockClear();

    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    await user.click(within(zoeRow).getByRole('button', { name: 'Mail call received' }));

    await waitFor(() => {
      expect(api.updateVeteranMailCallReceived).toHaveBeenCalledWith('vet-zeta', true);
    });
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Mail call received updated');
  });

  test('saves mail call notes through PATCH /veterans/{id}/mail-call-notes and never the PUT fallback', async () => {
    const user = userEvent.setup();
    await openMailCall(user);

    const detailsBefore = api.getFlightDetails.mock.calls.length;
    const assignmentsBefore = api.getFlightAssignments.mock.calls.length;
    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    await user.click(within(zoeRow).getByRole('button', { name: 'Mail call notes for Zoe Zeta: Call Tuesday' }));
    const notes = within(zoeRow).getByRole('textbox', { name: 'Mail call notes' });
    expect(notes.tagName).toBe('TEXTAREA');
    expect(notes).toHaveAttribute('rows', '2');
    await user.clear(notes);
    await user.type(notes, 'Left at desk');
    await user.tab();

    await waitFor(() => {
      expect(api.updateVeteranMailCallNotes).toHaveBeenCalledWith('vet-zeta', 'Left at desk');
      expect(api.getFlightDetails).toHaveBeenCalledTimes(detailsBefore + 1);
      expect(api.getFlightAssignments).toHaveBeenCalledTimes(assignmentsBefore + 1);
    });
    expect(toast.success.mock.calls.filter(([message]) => message === 'Mail call notes updated')).toHaveLength(1);
    expect(api.getVeteran).not.toHaveBeenCalled();
    expect(api.updateVeteran).not.toHaveBeenCalled();
    expect(api.getGuardian).not.toHaveBeenCalled();
    expect(api.updateGuardian).not.toHaveBeenCalled();
  });

  test('disables mail call controls for a read-only user', async () => {
    const user = userEvent.setup();
    mockCan.mockImplementation((permission) => permission === 'records:read' || permission === 'exports:read');
    await openMailCall(user);

    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    expect(within(zoeRow).getByRole('button', { name: 'Mail call received' })).toBeDisabled();
    expect(within(zoeRow).getByRole('button', { name: 'Mail call adopt' })).toBeDisabled();
    expect(within(zoeRow).getByText('Call Tuesday')).toBeInTheDocument();
    expect(within(zoeRow).queryByRole('textbox', { name: 'Mail call notes' })).not.toBeInTheDocument();
    expect(viewButton('Ops')).toBeEnabled();
  });

  test('disables mail call controls on a completed flight', async () => {
    const user = userEvent.setup();
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));
    await openMailCall(user);

    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    expect(within(zoeRow).getByRole('button', { name: 'Mail call received' })).toBeDisabled();
    expect(within(zoeRow).getByRole('button', { name: 'Mail call adopt' })).toBeDisabled();
    expect(within(zoeRow).getByText('Call Tuesday')).toBeInTheDocument();
    expect(within(zoeRow).queryByRole('textbox', { name: 'Mail call notes' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Print guardian list' })).toBeEnabled();
  });

  test('shows Vet Missing Mail on the veteran row only after the guardian is trained', async () => {
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    const annRow = screen.getByRole('link', { name: 'Ann Apple' }).closest('tr');
    const umaRow = screen.getByRole('link', { name: 'Uma Solo' }).closest('tr');

    expect(within(zoeRow).getByText('Vet Missing Mail')).toBeInTheDocument();
    expect(within(annRow).getByText('Ready')).toBeInTheDocument();
    expect(within(annRow).queryByText('Vet Missing Mail')).not.toBeInTheDocument();
    expect(within(umaRow).queryByText('Vet Missing Mail')).not.toBeInTheDocument();
    expect(within(umaRow).getByText('Needs guardian')).toBeInTheDocument();
  });

  test('Issues Only includes a trained veteran who is missing mail', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();

    await chooseIssuesOnly(user);

    expect(screen.getByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Solo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ann Apple' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gail Apple' })).not.toBeInTheDocument();
  });

  test('status sort lists a vet missing mail pair ahead of a ready pair', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Ann Apple' })).toBeInTheDocument();

    await user.click(sortCombobox());
    await user.click(await screen.findByRole('option', { name: 'Status' }));

    const roster = screen.getByRole('table');
    const names = within(roster)
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(names.indexOf('Zoe Zeta')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('Zoe Zeta')).toBeLessThan(names.indexOf('Ann Apple'));
  });

  test('still shows Vet Missing Mail on a completed flight', async () => {
    api.getFlight.mockResolvedValue(flightDocument({ completed: true }));
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    const annRow = screen.getByRole('link', { name: 'Ann Apple' }).closest('tr');
    expect(within(zoeRow).getByText('Vet Missing Mail')).toBeInTheDocument();
    expect(within(annRow).getByText('Ready')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  test('Missing mail only applies while the Mail Call layout is active and persists per flight', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Ann Apple' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Mail Call view filters' })).not.toBeInTheDocument();

    await chooseColumns(user, 'Mail Call');
    const mailContext = screen.getByRole('region', { name: 'Mail Call view filters' });
    const toggle = within(mailContext).getByRole('button', { name: 'Missing mail only' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);

    expect(screen.getByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gary Zeta' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Solo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ann Apple' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gail Apple' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Casey Crew' })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(rosterControlParam('missingMail')).toBe('1');
      expect(rosterControlParam('mailFocus') ?? '1').toBe('1');
    });

    await chooseColumns(user, 'Ops');
    expect(screen.queryByRole('region', { name: 'Mail Call view filters' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ann Apple' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Casey Crew' })).toBeInTheDocument();
    expect(rosterControlParam('missingMail')).toBe('1');

    await chooseColumns(user, 'Mail Call');
    expect(screen.queryByRole('link', { name: 'Ann Apple' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Casey Crew' })).not.toBeInTheDocument();

    await resetRosterFilters(user);
    expect(await screen.findByRole('link', { name: 'Ann Apple' })).toBeInTheDocument();
    await waitFor(() => {
      expect(rosterControlParam('missingMail')).toBeFalsy();
      expect(rosterControlParam('mailFocus') ?? '1').toBe('1');
    });
  });

  test('Veterans focus defaults on for Mail Call, hides guardian rows, and persists when turned off', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Ann Apple' })).toBeInTheDocument();

    await chooseColumns(user, 'Mail Call');
    const mailContext = screen.getByRole('region', { name: 'Mail Call view filters' });
    const veteransFocus = within(mailContext).getByRole('button', { name: 'Veterans focus' });
    expect(veteransFocus).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gary Zeta' })).not.toBeInTheDocument();

    await user.click(veteransFocus);
    expect(veteransFocus).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: 'Gary Zeta' })).toBeInTheDocument();

    await waitFor(() => {
      expect(rosterControlParam('mailFocus')).toBe('0');
    });
  });

  test('restores Missing mail only after leaving and returning to the flight', async () => {
    const user = userEvent.setup();
    localStorage.setItem(ACTIVITY_PRESET_STORAGE_KEY, 'mailcall');
    localStorage.setItem(
      'sshf.flightRosterControls.v1.flight-214',
      JSON.stringify({
        version: 1,
        missingMailOnly: true,
        nameFilter: '',
        statusFilter: 'all',
        busFilter: 'all',
        planeFilter: 'all',
        assignedCallerFilter: 'all',
        sortBy: 'name',
        noGuardianOnly: false,
        trainingTypeFilter: [],
        trainingGuardiansFocus: true,
      })
    );

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Solo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ann Apple' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Casey Crew' })).not.toBeInTheDocument();
    const mailContext = screen.getByRole('region', { name: 'Mail Call view filters' });
    expect(within(mailContext).getByRole('button', { name: 'Missing mail only' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(rosterControlParam('missingMail')).toBe('1');
  });
});

const CREW_POSITIONS = ['Bus Captain', 'Tour Lead', 'Medical Team', 'PR', 'Fly Ahead', 'Photographer'];
